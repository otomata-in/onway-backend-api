import {
  PHASE3_CATEGORY_SCHEMAS,
  PHASE3_MODE_KEYS,
  type CategorySchemaDto,
  type ModerationAppealDto,
  type ModerationQueueItemDto,
} from '@sellox/contracts';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  buildValidatedAppealDecision,
  evaluateAppealDecisionGate,
} from '../src/app/appeals/appealsModel';
import { AppealsWorkbenchView } from '../src/app/appeals/page';
import RootLayout from '../src/app/layout';
import {
  KOCHI_ERNAKULAM_DEFAULT_POLYGON,
  buildLocalityBoundaryActivationPatch,
  closeGeoPolygonRing,
  validateServiceBoundaryPolygon,
} from '../src/app/geography/geographyModel';
import { GeographyEditorView } from '../src/app/geography/page';
import { AdminLoginView } from '../src/app/login/page';
import {
  executeEmergencyMcpTokenRevoke,
  prioritizeMcpScrapingAlerts,
} from '../src/app/mcp/mcpGovernanceModel';
import { McpGovernanceView } from '../src/app/mcp/page';
import { PlatformKpiOverviewView } from '../src/app/page';
import ModerationQueuePage from '../src/app/queue/page';
import { ModerationQueueWorkbench } from '../src/components/moderation/ModerationQueueWorkbench';
import { CategorySchemasEditorView } from '../src/app/schemas/page';
import {
  getPhase3SchemasGroupedByMode,
  prepareCategorySchemaEdit,
  publishCategorySchemaWithPropagationCheck,
} from '../src/app/schemas/schemaEditorModel';
import {
  buildDuplicatePhotoClusterDiffs,
  buildListingModerationPayload,
  buildTierEnforcementSuspendPayload,
  computePhashHammingDistance,
  computeQ10aPriorityScore,
  prioritizeModerationQueue,
} from '../src/components/moderation/moderationWorkbenchModel';
import {
  AdminApiHttpError,
  createAdminApiClient,
  type FetchLike,
} from '../src/lib/apiClient';
import {
  AdminRbacError,
  assertAdminOnly,
  assertModeratorOrAdmin,
  canEditPlatformGovernance,
  canOverturnTier4Suspension,
  evaluateAdminAccess,
  parseAdminSessionCookie,
  resolveServerAdminActor,
  type AdminActorIdentity,
} from '../src/lib/authGuard';
import {
  FALLBACK_ADMIN_METRICS,
  buildModeSupplyBreakdown,
  evaluateModerationSlaTicker,
} from '../src/lib/kpiModel';

const STANDARD_USER: AdminActorIdentity = {
  userId: '10000000-0000-4000-8000-000000000001',
  displayName: 'Standard Consumer',
  role: 'USER',
};

const MODERATOR_M1: AdminActorIdentity = {
  userId: '20000000-0000-4000-8000-000000000001',
  displayName: 'Moderator M1',
  role: 'MODERATOR',
};

const MODERATOR_M2: AdminActorIdentity = {
  userId: '20000000-0000-4000-8000-000000000002',
  displayName: 'Moderator M2',
  role: 'MODERATOR',
};

const ADMIN_A1: AdminActorIdentity = {
  userId: '30000000-0000-4000-8000-000000000001',
  displayName: 'Admin A1',
  role: 'ADMIN',
};

function jsonResponse(status: number, payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('P3-QA-02: @sellox/admin RBAC, 4-Eyes Appeals, Live Schema & MCP Revoke Suite', () => {
  describe('1. RBAC Guard & Platform KPI / < 4h SLA Ticker (P3-ADM-01)', () => {
    it('rejects anonymous users with 401 -> /login and standard USER tokens with 403 FORBIDDEN', () => {
      const anon = evaluateAdminAccess(null);
      expect(anon.allowed).toBe(false);
      if (!anon.allowed) {
        expect(anon.statusCode).toBe(401);
        expect(anon.code).toBe('UNAUTHORIZED');
        expect(anon.redirectTo).toBe('/login');
      }

      const userDecision = evaluateAdminAccess(STANDARD_USER);
      expect(userDecision.allowed).toBe(false);
      if (!userDecision.allowed) {
        expect(userDecision.statusCode).toBe(403);
        expect(userDecision.code).toBe('FORBIDDEN');
        expect(userDecision.redirectTo).toBeNull();
      }

      expect(() => assertModeratorOrAdmin(STANDARD_USER)).toThrowError(
        AdminRbacError,
      );
      expect(() => assertAdminOnly(MODERATOR_M1)).toThrowError(AdminRbacError);
    });

    it('grants MODERATOR and ADMIN access while reserving governance & Tier 4 overturns for ADMIN', () => {
      const modAccess = evaluateAdminAccess(MODERATOR_M1);
      const adminAccess = evaluateAdminAccess(ADMIN_A1, {
        requireAdminOnly: true,
      });

      expect(modAccess.allowed).toBe(true);
      expect(adminAccess.allowed).toBe(true);
      expect(canEditPlatformGovernance(MODERATOR_M1)).toBe(false);
      expect(canEditPlatformGovernance(ADMIN_A1)).toBe(true);
      expect(canOverturnTier4Suspension(MODERATOR_M1, false)).toBe(true);
      expect(canOverturnTier4Suspension(MODERATOR_M1, true)).toBe(false);
      expect(canOverturnTier4Suspension(ADMIN_A1, true)).toBe(true);
    });

    it('parses session cookies / env actors and evaluates < 4h (240m) SLA bands & mode supply', () => {
      const rawSession = JSON.stringify({
        userId: ADMIN_A1.userId,
        displayName: 'Admin A1',
        role: 'ADMIN',
        accessToken: 'sx_jwt_valid_admin_token',
      });
      const encoded = Buffer.from(rawSession, 'utf8').toString('base64url');
      expect(parseAdminSessionCookie(encoded)?.role).toBe('ADMIN');
      expect(parseAdminSessionCookie('not-json')).toBeNull();

      const fromEnv = resolveServerAdminActor(null, {
        SELLOX_ADMIN_ACTOR_ID: MODERATOR_M1.userId ?? '',
        SELLOX_ADMIN_ACTOR_ROLE: 'MODERATOR',
        SELLOX_ADMIN_ACCESS_TOKEN: 'sx_jwt_mod_env_token',
      });
      expect(fromEnv?.role).toBe('MODERATOR');

      expect(evaluateModerationSlaTicker(42).band).toBe('HEALTHY');
      expect(evaluateModerationSlaTicker(200).band).toBe('WARNING');
      expect(evaluateModerationSlaTicker(245).band).toBe('BREACHED');
      expect(evaluateModerationSlaTicker(245).withinTarget).toBe(false);
      expect(evaluateModerationSlaTicker(null).band).toBe('NO_DATA');

      const supply = buildModeSupplyBreakdown(
        FALLBACK_ADMIN_METRICS.activeListingsByMode,
      );
      expect(supply.length).toBeGreaterThanOrEqual(10);
      expect(supply.some((r) => r.modeKey === 'pets' && r.isPhase3Mode)).toBe(
        true,
      );
    });

    it('renders zero KPI data when USER accesses PlatformKpiOverviewView (403 FORBIDDEN screen)', () => {
      const deniedHtml = renderToStaticMarkup(
        createElement(PlatformKpiOverviewView, {
          actor: STANDARD_USER,
          metrics: FALLBACK_ADMIN_METRICS,
        }),
      );
      expect(deniedHtml).toContain('403');
      expect(deniedHtml).toContain('FORBIDDEN');
      expect(deniedHtml).not.toContain('Active Supply Breakdown by Mode');

      const allowedHtml = renderToStaticMarkup(
        createElement(PlatformKpiOverviewView, {
          actor: ADMIN_A1,
          metrics: FALLBACK_ADMIN_METRICS,
        }),
      );
      expect(allowedHtml).toContain('Platform KPI');
      expect(allowedHtml).toContain('SLA Band: HEALTHY');

      const loginHtml = renderToStaticMarkup(
        createElement(AdminLoginView, { currentActor: STANDARD_USER }),
      );
      expect(loginHtml).toContain('403 FORBIDDEN');
    });
  });

  describe('2. Moderation Queue Q10a, pHash Hamming <= 8 Cluster & Tier 1–4 Suspend (P3-ADM-02)', () => {
    it('computes 64-bit pHash Hamming distance and filters cross-seller <= 8 bit photo duplicates', () => {
      expect(
        computePhashHammingDistance('f0e1d2c3b4a59687', 'f0e1d2c3b4a59687'),
      ).toBe(0);
      // Last nibble 0x7 (0111) vs 0x2 (0010) -> 2 bits different
      expect(
        computePhashHammingDistance('f0e1d2c3b4a59687', 'f0e1d2c3b4a59682'),
      ).toBe(2);
      expect(() => computePhashHammingDistance('bad', '123')).toThrow();

      const diffs = buildDuplicatePhotoClusterDiffs({
        sourceListingId: '31111111-1111-4111-8111-111111111111',
        sourceSellerId: '41111111-1111-4111-8111-111111111111',
        sourcePhashHex: 'f0e1d2c3b4a59687',
        candidates: [
          // Same seller relist -> ignored
          {
            listingId: '39999999-9999-4999-8999-999999999999',
            publicCode: 'SX-SAME-01',
            title: 'Same Seller Relist',
            sellerId: '41111111-1111-4111-8111-111111111111',
            sellerDisplayName: 'Same Seller',
            status: 'EXPIRED',
            pHashHex: 'f0e1d2c3b4a59687',
            thumbnailUrl: null,
            createdAt: '2026-12-15T10:00:00.000Z',
          },
          // Cross-seller 2-bit match -> included
          {
            listingId: '32222222-2222-4222-8222-222222222222',
            publicCode: 'SX-TVM-4410',
            title: 'Original Verified Listing',
            sellerId: '42222222-2222-4222-8222-222222222222',
            sellerDisplayName: 'Verified Seller',
            status: 'ACTIVE',
            pHashHex: 'f0e1d2c3b4a59682',
            thumbnailUrl: null,
            createdAt: '2026-12-18T10:00:00.000Z',
          },
          // Cross-seller > 8 bits different -> excluded
          {
            listingId: '33333333-3333-4333-8333-333333333333',
            publicCode: 'SX-KOC-1009',
            title: 'Unrelated Sofa Photo',
            sellerId: '43333333-3333-4333-8333-333333333333',
            sellerDisplayName: 'Other Seller',
            status: 'ACTIVE',
            pHashHex: '0f1e2d3c4b5a6978',
            thumbnailUrl: null,
            createdAt: '2026-12-19T10:00:00.000Z',
          },
        ],
      });

      expect(diffs).toHaveLength(1);
      expect(diffs[0]?.matchedPublicCode).toBe('SX-TVM-4410');
      expect(diffs[0]?.hammingDistanceBits).toBe(2);
    });

    it('ranks Q10a moderation queue items and validates reason-coded moderate & Tier 2–4 suspend payloads', () => {
      const scoreHigh = computeQ10aPriorityScore({
        highestRiskScore: 90,
        openReportCount: 2,
        queuedSinceIso: '2026-12-22T10:00:00.000Z',
        nowMs: Date.parse('2026-12-22T12:00:00.000Z'),
      });
      const scoreLow = computeQ10aPriorityScore({
        highestRiskScore: 20,
        openReportCount: 1,
        queuedSinceIso: '2026-12-22T11:00:00.000Z',
        nowMs: Date.parse('2026-12-22T12:00:00.000Z'),
      });
      expect(scoreHigh).toBeGreaterThan(scoreLow);

      const baseItem: ModerationQueueItemDto = {
        listing: {
          id: '31111111-1111-4111-8111-111111111111',
          publicCode: 'SX-001',
          modeKey: 'gadgets',
          categoryKey: 'gadgets.mobile',
          listingType: 'SALE',
          status: 'PENDING_REVIEW',
          title: 'Low Risk Item',
          priceInr: 12000,
          localityName: 'Pattom',
          district: 'Thiruvananthapuram',
          publicLocation: { lat: 8.52, lng: 76.94 },
          thumbnailUrl: null,
          isPromoted: false,
          publishedAt: null,
          createdAt: '2026-12-22T11:00:00.000Z',
        },
        seller: {
          id: '41111111-1111-4111-8111-111111111111',
          displayName: 'Seller One',
          status: 'ACTIVE',
          trustScore: 65,
          strikeCount60d: 0,
          verifications: ['PHONE'],
          createdAt: '2026-12-01T10:00:00.000Z',
        },
        priorityScore: scoreLow,
        highestRiskScore: 20,
        riskLevel: 'LOW',
        openReportCount: 1,
        verifiedReportCount: 0,
        hasOpenAppeal: false,
        riskSignals: [],
        openReports: [],
        queuedSince: '2026-12-22T11:00:00.000Z',
      };

      const highRiskItem: ModerationQueueItemDto = {
        ...baseItem,
        listing: {
          ...baseItem.listing,
          id: '32222222-2222-4222-8222-222222222222',
          publicCode: 'SX-002',
          title: 'High Risk Duplicate Photo Item',
        },
        priorityScore: scoreHigh,
        highestRiskScore: 90,
        riskLevel: 'HIGH',
      };

      const sorted = prioritizeModerationQueue([baseItem, highRiskItem], {
        kind: 'HIGH_RISK',
      });
      expect(sorted).toHaveLength(1);
      expect(sorted[0]?.listing.publicCode).toBe('SX-002');

      const rejectBody = buildListingModerationPayload({
        actor: MODERATOR_M1,
        action: 'REJECT',
        reasonCode: 'DUPLICATE_SPAM',
        note: 'Confirmed stolen photo cluster',
        resolveReportIds: ['61111111-1111-4111-8111-111111111111'],
      });
      expect(rejectBody.action).toBe('REJECT');

      const tier3 = buildTierEnforcementSuspendPayload({
        actor: MODERATOR_M1,
        tier: 'TIER_3_TEMP_SUSPEND',
        reason: 'Repeated duplicate spam listings',
        reasonCode: 'DUPLICATE_SPAM',
        durationDays: 14,
      });
      expect(tier3.durationDays).toBe(14);

      const tier4 = buildTierEnforcementSuspendPayload({
        actor: MODERATOR_M1,
        tier: 'TIER_4_PERMANENT_BAN',
        reason: 'Confirmed QR advance payment fraud',
        reasonCode: 'SCAM_CONFIRMED',
      });
      expect(tier4.durationDays).toBeNull();

      // Moderator cannot suspend another moderator; only ADMIN can
      expect(() =>
        buildTierEnforcementSuspendPayload({
          actor: MODERATOR_M1,
          tier: 'TIER_2_WARN',
          targetIsModerator: true,
          reason: 'Moderator audit warning',
          reasonCode: 'POLICY_AUDIT',
        }),
      ).toThrowError(AdminRbacError);

      const queueHtml = renderToStaticMarkup(createElement(ModerationQueuePage));
      expect(queueHtml).toContain('Priority Moderation Queue');
      expect(queueHtml).toContain('Loading live moderation queue');
      expect(queueHtml).toContain('High Risk');

      const workbenchHtml = renderToStaticMarkup(
        createElement(ModerationQueueWorkbench, {
          actor: MODERATOR_M1,
          items: [{ ...highRiskItem, verifiedReportCount: 1, hasOpenAppeal: true }],
          selectedListingPhashHex: 'f0e1d2c3b4a59687',
          duplicateMatches: buildDuplicatePhotoClusterDiffs({
            sourceListingId: highRiskItem.listing.id,
            sourceSellerId: highRiskItem.seller.id,
            sourcePhashHex: 'f0e1d2c3b4a59687',
            candidates: [
              {
                listingId: '39999999-9999-4999-8999-999999999991',
                publicCode: 'SX-TVM-4410',
                title: 'Original Verified Listing',
                sellerId: '42222222-2222-4222-8222-222222222222',
                sellerDisplayName: 'Verified Seller',
                status: 'ACTIVE',
                pHashHex: 'f0e1d2c3b4a59682',
                thumbnailUrl: null,
                createdAt: '2026-12-18T10:00:00.000Z',
              },
            ],
          }),
          liveFetch: false,
        }),
      );
      expect(workbenchHtml).toContain('2 / 64 bits');
      expect(workbenchHtml).toContain('OPEN APPEAL');
      expect(workbenchHtml).toContain('Remove Listing (+1 Strike)');
      expect(workbenchHtml).toContain('Suspend Seller');
    });
  });

  describe('3. Appeals Strict 4-Eyes Rule & ADMIN-Only Tier 4 Overturn Gate (P3-ADM-03)', () => {
    const baseAppeal: ModerationAppealDto = {
      id: '81111111-1111-4111-8111-111111111111',
      moderationActionId: '82222222-2222-4222-8222-222222222222',
      originalModeratorId: MODERATOR_M1.userId ?? '',
      actionType: 'REMOVE',
      targetType: 'LISTING',
      targetId: '31111111-1111-4111-8111-111111111111',
      isTier4PermanentBan: false,
      appellantId: '41111111-1111-4111-8111-111111111111',
      reviewerId: null,
      status: 'SUBMITTED',
      reasonCode: null,
      reasonText: 'Original purchase receipt uploaded for verification.',
      evidenceMediaIds: [],
      decisionNote: null,
      actionCreatedAt: '2026-12-21T10:00:00.000Z',
      decidedAt: null,
      version: 1,
      createdAt: '2026-12-22T09:00:00.000Z',
      updatedAt: '2026-12-22T09:00:00.000Z',
    };

    it('blocks appeal adjudication when originalModeratorId === actorId or appellantId === actorId (4-eyes)', () => {
      const m1Gate = evaluateAppealDecisionGate(baseAppeal, MODERATOR_M1);
      expect(m1Gate.isFourEyesBlocked).toBe(true);
      expect(m1Gate.canUphold).toBe(false);
      expect(m1Gate.canOverturn).toBe(false);
      expect(m1Gate.blockReasonCode).toBe('FOUR_EYES_ORIGINAL_MODERATOR');

      expect(() =>
        buildValidatedAppealDecision({
          appeal: baseAppeal,
          actor: MODERATOR_M1,
          decision: 'REJECT_UPHOLD',
          reasonCode: 'SELF_CONFIRM',
        }),
      ).toThrowError(AdminRbacError);

      // Appellant === actor check
      const selfAppeal: ModerationAppealDto = {
        ...baseAppeal,
        originalModeratorId: ADMIN_A1.userId ?? '',
        appellantId: MODERATOR_M2.userId ?? '',
      };
      const selfGate = evaluateAppealDecisionGate(selfAppeal, MODERATOR_M2);
      expect(selfGate.isFourEyesBlocked).toBe(true);
      expect(selfGate.blockReasonCode).toBe('FOUR_EYES_SELF_APPEAL');

      // Independent Moderator M2 CAN decide standard (non-Tier-4) appeal authored by M1
      const m2Gate = evaluateAppealDecisionGate(baseAppeal, MODERATOR_M2);
      expect(m2Gate.canUphold).toBe(true);
      expect(m2Gate.canOverturn).toBe(true);

      const validDecision = buildValidatedAppealDecision({
        appeal: baseAppeal,
        actor: MODERATOR_M2,
        decision: 'APPROVE_OVERTURN',
        reasonCode: 'INVOICE_VERIFIED',
        decisionNote: 'Verified GST invoice matches IMEI.',
      });
      expect(validDecision.decision).toBe('APPROVE_OVERTURN');
    });

    it('blocks MODERATOR from overturning Tier 4 permanent suspensions while allowing ADMIN', () => {
      const tier4Appeal: ModerationAppealDto = {
        ...baseAppeal,
        actionType: 'SUSPEND_USER',
        targetType: 'USER',
        isTier4PermanentBan: true,
      };

      const modGate = evaluateAppealDecisionGate(tier4Appeal, MODERATOR_M2);
      expect(modGate.canUphold).toBe(true);
      expect(modGate.canOverturn).toBe(false);
      expect(modGate.isTier4OverturnRestricted).toBe(true);
      expect(modGate.blockReasonCode).toBe('TIER4_ADMIN_REQUIRED');

      expect(() =>
        buildValidatedAppealDecision({
          appeal: tier4Appeal,
          actor: MODERATOR_M2,
          decision: 'APPROVE_OVERTURN',
          reasonCode: 'FALSE_BAN',
        }),
      ).toThrowError(AdminRbacError);

      const adminGate = evaluateAppealDecisionGate(tier4Appeal, ADMIN_A1);
      expect(adminGate.canOverturn).toBe(true);
      const adminOverturn = buildValidatedAppealDecision({
        appeal: tier4Appeal,
        actor: ADMIN_A1,
        decision: 'APPROVE_OVERTURN',
        reasonCode: 'KYC_CLEARED_BY_ADMIN',
      });
      expect(adminOverturn.decision).toBe('APPROVE_OVERTURN');

      // System auto-quarantine (originalModeratorId === null) -> any moderator/admin can review
      const systemAutoGate = evaluateAppealDecisionGate(
        {
          ...baseAppeal,
          originalModeratorId: null,
        },
        MODERATOR_M1,
      );
      expect(systemAutoGate.isFourEyesBlocked).toBe(false);
      expect(systemAutoGate.canUphold).toBe(true);
      expect(systemAutoGate.canOverturn).toBe(true);

      const appealsHtml = renderToStaticMarkup(
        createElement(AppealsWorkbenchView, { actor: MODERATOR_M1 }),
      );
      expect(appealsHtml).toContain('Moderation Appeals Workbench');
    });
  });

  describe('4. Live Category Schema Validation + schemaVersion Bump for Phase 3 Modes (P3-ADM-04)', () => {
    it('validates CategorySchemaDto edits, bumps schemaVersion across all 5 P3 modes, and enforces pets/free invariants', async () => {
      const grouped = getPhase3SchemasGroupedByMode();
      expect(grouped.map((g) => g.modeKey)).toEqual([...PHASE3_MODE_KEYS]);

      const sampleByMode: Record<string, CategorySchemaDto> = {
        fashion: PHASE3_CATEGORY_SCHEMAS['fashion.mens'],
        hobbies: PHASE3_CATEGORY_SCHEMAS['hobbies.books'],
        pets: PHASE3_CATEGORY_SCHEMAS['pets.dogs'],
        commercial: PHASE3_CATEGORY_SCHEMAS['commercial.machinery'],
        free: PHASE3_CATEGORY_SCHEMAS['free.household'],
      };

      // Moderator cannot edit schemas (403 FORBIDDEN)
      expect(() =>
        prepareCategorySchemaEdit({
          actor: MODERATOR_M1,
          currentSchema: PHASE3_CATEGORY_SCHEMAS['fashion.mens'],
          draftInput: { ...PHASE3_CATEGORY_SCHEMAS['fashion.mens'] },
        }),
      ).toThrowError(AdminRbacError);

      // Every Phase 3 mode validates and bumps schemaVersion by +1
      for (const modeKey of PHASE3_MODE_KEYS) {
        const current = sampleByMode[modeKey];
        expect(current).toBeDefined();
        if (!current) continue;

        const bumped = prepareCategorySchemaEdit({
          actor: ADMIN_A1,
          currentSchema: current,
          draftInput: JSON.stringify({
            ...current,
            name: {
              en: `${current.name.en} (Updated)`,
              ml: current.name.ml,
            },
          }),
        });
        expect(bumped.nextVersion).toBe(current.schemaVersion + 1);
        expect(bumped.validatedSchema.schemaVersion).toBe(
          current.schemaVersion + 1,
        );
      }

      // Rejects pets schema weakening age_weeks < 8
      const petsDogs = PHASE3_CATEGORY_SCHEMAS['pets.dogs'];
      const illegalPuppySchema = {
        ...petsDogs,
        fields: petsDogs.fields.map((f) =>
          f.key === 'age_weeks'
            ? { ...f, validation: { min: 4, max: 500 } }
            : f,
        ),
      };
      expect(() =>
        prepareCategorySchemaEdit({
          actor: ADMIN_A1,
          currentSchema: petsDogs,
          draftInput: illegalPuppySchema,
        }),
      ).toThrow(/age_weeks/);

      // Rejects free mode unlocking SALE
      const freeHousehold = PHASE3_CATEGORY_SCHEMAS['free.household'];
      expect(() =>
        prepareCategorySchemaEdit({
          actor: ADMIN_A1,
          currentSchema: freeHousehold,
          draftInput: {
            ...freeHousehold,
            allowedListingTypes: ['SALE', 'GIVEAWAY'],
          },
        }),
      ).toThrow(/GIVEAWAY/);

      // Verifies live HTTP PATCH -> GET propagation via AdminApiClient
      let storedSchema: CategorySchemaDto =
        PHASE3_CATEGORY_SCHEMAS['fashion.watches'];
      const mockFetch: FetchLike = async (input, init) => {
        const url = String(input);
        const method = init?.method ?? 'GET';
        if (
          method === 'PATCH' &&
          url.endsWith('/v1/admin/categories/fashion.watches/schema')
        ) {
          expect(
            (init?.headers as Record<string, string>)['Authorization'],
          ).toBe('Bearer sx_admin_jwt');
          expect(
            (init?.headers as Record<string, string>)['Idempotency-Key'],
          ).toBeTruthy();
          storedSchema = JSON.parse(String(init?.body)) as CategorySchemaDto;
          return jsonResponse(200, {
            data: storedSchema,
            meta: { requestId: 'req-schema-patch-1' },
          });
        }
        if (
          method === 'GET' &&
          url.endsWith('/v1/categories/fashion.watches/schema')
        ) {
          return jsonResponse(200, {
            data: storedSchema,
            meta: { requestId: 'req-schema-get-1' },
          });
        }
        return jsonResponse(404, {
          error: {
            code: 'NOT_FOUND',
            message: 'Route not found',
            requestId: 'req-404',
          },
        });
      };

      const client = createAdminApiClient({
        baseUrl: 'https://api.sellox.app',
        accessToken: 'sx_admin_jwt',
        fetchImpl: mockFetch,
      });

      const propagation = await publishCategorySchemaWithPropagationCheck({
        client,
        actor: ADMIN_A1,
        currentSchema: PHASE3_CATEGORY_SCHEMAS['fashion.watches'],
        draftInput: {
          ...PHASE3_CATEGORY_SCHEMAS['fashion.watches'],
        },
      });
      expect(propagation.propagatedToPublicEndpoint).toBe(true);
      expect(propagation.publishedVersion).toBe(
        PHASE3_CATEGORY_SCHEMAS['fashion.watches'].schemaVersion + 1,
      );

      const schemasHtml = renderToStaticMarkup(
        createElement(CategorySchemasEditorView, { actor: ADMIN_A1 }),
      );
      expect(schemasHtml).toContain('Live Category Schema');
    });
  });

  describe('5. GeoJSON Polygon Ring Closure & Emergency MCP Token Revocation (P3-ADM-03 & P3-ADM-04)', () => {
    it('rejects unclosed or collinear GeoJSON polygon rings and builds ADMIN Kochi boundary activation patches', () => {
      // Unclosed ring (first !== last) -> rejected
      const unclosedRing = {
        type: 'Polygon',
        coordinates: [
          [
            [76.2412, 9.9312],
            [76.3725, 9.9312],
            [76.3725, 10.0685],
            [76.2412, 10.0685],
          ],
        ],
      };
      const unclosedResult = validateServiceBoundaryPolygon(unclosedRing);
      expect(unclosedResult.valid).toBe(false);
      expect(unclosedResult.errors.join(' ')).toMatch(/closed/i);

      // Collinear zero-area ring -> rejected
      const collinearRing = {
        type: 'Polygon',
        coordinates: [
          [
            [76.2, 9.9],
            [76.3, 10.0],
            [76.4, 10.1],
            [76.2, 9.9],
          ],
        ],
      };
      expect(validateServiceBoundaryPolygon(collinearRing).valid).toBe(false);

      // Auto-close helper produces a valid closed ring
      const closed = closeGeoPolygonRing([
        [76.2412, 9.9312],
        [76.3725, 9.9312],
        [76.3725, 10.0685],
        [76.2412, 10.0685],
      ]);
      expect(validateServiceBoundaryPolygon(closed).valid).toBe(true);

      // MODERATOR blocked from boundary activation; ADMIN allowed
      expect(() =>
        buildLocalityBoundaryActivationPatch({
          actor: MODERATOR_M1,
          names: { en: 'Kakkanad', ml: 'കാക്കനാട്' },
          district: 'Ernakulam',
          boundary: KOCHI_ERNAKULAM_DEFAULT_POLYGON,
          enabledForSelling: true,
        }),
      ).toThrowError(AdminRbacError);

      const kochiPatch = buildLocalityBoundaryActivationPatch({
        actor: ADMIN_A1,
        names: { en: 'Kakkanad', ml: 'കാക്കനാട്' },
        district: 'Ernakulam',
        boundary: KOCHI_ERNAKULAM_DEFAULT_POLYGON,
        enabledForSelling: true,
        aliases: ['Infopark Kochi', 'SmartCity'],
      });
      expect(kochiPatch.enabledForSelling).toBe(true);
      expect(kochiPatch.district).toBe('Ernakulam');

      const geoHtml = renderToStaticMarkup(
        createElement(GeographyEditorView, { actor: MODERATOR_M1 }),
      );
      expect(geoHtml).toContain('Read-Only Mode');
    });

    it('ranks SUSPICIOUS_MCP_SCRAPING alerts, executes < 100ms emergency DELETE /v1/admin/api-tokens/:id, and surfaces API 403 envelopes', async () => {
      const alerts = prioritizeMcpScrapingAlerts([
        {
          signalId: 'c1111111-1111-4111-8111-111111111111',
          signalType: 'SUSPICIOUS_MCP_SCRAPING',
          riskLevel: 'HIGH',
          score: 85,
          pattern: 'ID_ENUMERATION',
          tokenId: 'd1111111-1111-4111-8111-111111111111',
          tokenPrefix: 'sx_pat_oldrev',
          tokenKind: 'PAT',
          userId: 'e1111111-1111-4111-8111-111111111111',
          clientName: 'revoked-bot',
          callsLast5m: 50,
          callsLast24h: 200,
          exportRowsLast24h: 400,
          notFoundRatePct: 45,
          revokedAt: '2026-12-22T14:00:00.000Z',
          detectedAt: '2026-12-22T13:55:00.000Z',
        },
        {
          signalId: 'c2222222-2222-4222-8222-222222222222',
          signalType: 'SUSPICIOUS_MCP_SCRAPING',
          riskLevel: 'HIGH',
          score: 94,
          pattern: 'GRID_SWEEPING',
          tokenId: 'd2222222-2222-4222-8222-222222222222',
          tokenPrefix: 'sx_pat_active',
          tokenKind: 'PAT',
          userId: 'e2222222-2222-4222-8222-222222222222',
          clientName: 'active-sweeper',
          callsLast5m: 68,
          callsLast24h: 590,
          exportRowsLast24h: 1950,
          notFoundRatePct: 3,
          revokedAt: null,
          detectedAt: '2026-12-22T15:50:00.000Z',
        },
      ]);
      expect(alerts[0]?.tokenPrefix).toBe('sx_pat_active');

      const calls: Array<{ method: string; url: string }> = [];
      const mockFetch: FetchLike = async (input, init) => {
        const url = String(input);
        const method = init?.method ?? 'GET';
        calls.push({ method, url });

        const authHeader = (init?.headers as Record<string, string>)[
          'Authorization'
        ];
        if (authHeader === 'Bearer sx_user_jwt') {
          return jsonResponse(403, {
            error: {
              code: 'FORBIDDEN',
              message: 'Insufficient role for /v1/admin/*',
              requestId: 'req-forbidden-user',
            },
          });
        }

        if (
          method === 'DELETE' &&
          url.endsWith(
            '/v1/admin/api-tokens/d2222222-2222-4222-8222-222222222222',
          )
        ) {
          return jsonResponse(200, {
            data: { revoked: true },
            meta: { requestId: 'req-revoke-ok' },
          });
        }

        if (method === 'GET' && url.endsWith('/v1/admin/metrics')) {
          return jsonResponse(200, {
            data: FALLBACK_ADMIN_METRICS,
            meta: { requestId: 'req-metrics-ok' },
          });
        }

        return jsonResponse(404, {
          error: {
            code: 'NOT_FOUND',
            message: 'Unknown route',
            requestId: 'req-404',
          },
        });
      };

      const adminClient = createAdminApiClient({
        baseUrl: 'https://api.sellox.app',
        accessToken: () => 'sx_admin_jwt',
        fetchImpl: mockFetch,
      });

      // Standard USER actor blocked client-side before network call
      await expect(
        executeEmergencyMcpTokenRevoke({
          client: adminClient,
          actor: STANDARD_USER,
          tokenId: 'd2222222-2222-4222-8222-222222222222',
        }),
      ).rejects.toThrowError(AdminRbacError);

      // ADMIN executes 1-click emergency revoke < 100ms
      const outcome = await executeEmergencyMcpTokenRevoke({
        client: adminClient,
        actor: ADMIN_A1,
        tokenId: 'd2222222-2222-4222-8222-222222222222',
        idempotencyKey: 'idem-emergency-revoke-1',
      });
      expect(outcome.revoked).toBe(true);
      expect(outcome.elapsedMs).toBeLessThan(100);
      expect(calls).toEqual([
        {
          method: 'DELETE',
          url: 'https://api.sellox.app/v1/admin/api-tokens/d2222222-2222-4222-8222-222222222222',
        },
      ]);

      // Verify getMetrics + 403 error envelope parsing on AdminApiClient
      const metrics = await adminClient.getMetrics();
      expect(metrics.openReports).toBe(FALLBACK_ADMIN_METRICS.openReports);

      const userClient = createAdminApiClient({
        baseUrl: 'https://api.sellox.app',
        accessToken: 'sx_user_jwt',
        fetchImpl: mockFetch,
      });
      await expect(userClient.getMetrics()).rejects.toMatchObject({
        name: 'AdminApiHttpError',
        status: 403,
        code: 'FORBIDDEN',
      } satisfies Partial<AdminApiHttpError>);

      const mcpHtml = renderToStaticMarkup(
        createElement(McpGovernanceView, { actor: ADMIN_A1 }),
      );
      expect(mcpHtml).toContain('SUSPICIOUS_MCP_SCRAPING');
      expect(mcpHtml).toContain('Emergency Revoke Token');

      const layoutHtml = renderToStaticMarkup(
        createElement(RootLayout, {
          children: createElement('div', null, 'Admin Console Shell Child'),
        }),
      );
      expect(layoutHtml).toContain('Sell-Ox Admin');
      expect(layoutHtml).toContain('LIVE SLA TICKER');
    });

    it('exercises full /v1/admin/* client contract methods (queue, moderate, suspend, appeals, locality, mcp-usage)', async () => {
      const mockFetch: FetchLike = async (input, init) => {
        const url = String(input);
        const method = init?.method ?? 'GET';

        if (method === 'GET' && url.includes('/v1/admin/moderation/queue')) {
          return jsonResponse(200, {
            data: [],
            meta: {
              requestId: 'req-q',
              cursor: null,
              nextCursor: null,
              hasMore: false,
              limit: 20,
            },
          });
        }
        if (method === 'POST' && url.includes('/moderate')) {
          return jsonResponse(200, {
            data: {
              listingId: '31111111-1111-4111-8111-111111111111',
              newStatus: 'ACTIVE',
              moderationActionId: '71111111-1111-4111-8111-111111111111',
            },
            meta: { requestId: 'req-mod' },
          });
        }
        if (method === 'POST' && url.includes('/suspend')) {
          return jsonResponse(200, {
            data: {
              userId: '41111111-1111-4111-8111-111111111111',
              status: 'SUSPENDED',
              suspendedUntil: null,
              moderationActionId: '72222222-2222-4222-8222-222222222222',
            },
            meta: { requestId: 'req-susp' },
          });
        }
        if (method === 'GET' && url.includes('/v1/admin/appeals')) {
          return jsonResponse(200, {
            data: {
              items: [],
              pagination: {
                cursor: null,
                nextCursor: null,
                hasMore: false,
                limit: 20,
              },
            },
            meta: { requestId: 'req-app-list' },
          });
        }
        if (method === 'POST' && url.includes('/v1/admin/appeals/')) {
          return jsonResponse(200, {
            data: {
              id: '81111111-1111-4111-8111-111111111111',
              moderationActionId: '82222222-2222-4222-8222-222222222222',
              originalModeratorId: MODERATOR_M1.userId,
              appellantId: '41111111-1111-4111-8111-111111111111',
              reviewerId: ADMIN_A1.userId,
              status: 'OVERTURNED',
              reasonText: 'Valid purchase proof verified by Admin.',
              evidenceMediaIds: [],
              decisionNote: 'Restored',
              decidedAt: '2026-12-22T16:00:00.000Z',
              createdAt: '2026-12-22T09:00:00.000Z',
              updatedAt: '2026-12-22T16:00:00.000Z',
            },
            meta: { requestId: 'req-app-decide' },
          });
        }
        if (method === 'PATCH' && url.includes('/v1/admin/localities/')) {
          return jsonResponse(200, {
            data: {
              id: 'a1111111-1111-4111-8111-111111111111',
              name: 'Kakkanad',
              names: { en: 'Kakkanad', ml: 'കാക്കനാട്' },
              district: 'Ernakulam',
              state: 'Kerala',
              center: { lat: 10.0, lng: 76.3 },
              boundary: KOCHI_ERNAKULAM_DEFAULT_POLYGON,
              defaultRadiusKm: 10,
              enabledForSelling: true,
              aliases: ['Infopark Kochi'],
            },
            meta: { requestId: 'req-loc' },
          });
        }
        if (method === 'GET' && url.endsWith('/v1/admin/mcp-usage')) {
          return jsonResponse(200, {
            data: {
              totalCalls24h: 500,
              totalExportRows24h: 1200,
              rateLimitedCalls24h: 2,
              suspiciousAlerts: [],
              topTokens: [],
              generatedAt: '2026-12-22T16:00:00.000Z',
            },
            meta: { requestId: 'req-mcp' },
          });
        }

        return jsonResponse(404, {
          error: { code: 'NOT_FOUND', message: 'Not found', requestId: 'r404' },
        });
      };

      const client = createAdminApiClient({
        baseUrl: 'https://api.sellox.app/',
        accessToken: 'sx_admin_jwt',
        fetchImpl: mockFetch,
      });

      const queue = await client.getModerationQueue({ kind: 'HIGH_RISK' });
      expect(queue.items).toEqual([]);

      const modRes = await client.moderateListing(
        '31111111-1111-4111-8111-111111111111',
        { action: 'APPROVE', reasonCode: 'POLICY_COMPLIANT' },
      );
      expect(modRes.newStatus).toBe('ACTIVE');

      const suspRes = await client.suspendUser(
        '41111111-1111-4111-8111-111111111111',
        { action: 'SUSPEND_USER', reason: 'Confirmed fraud', durationDays: null },
      );
      expect(suspRes.status).toBe('SUSPENDED');

      const appeals = await client.getAppeals({ status: 'SUBMITTED' });
      expect(appeals.items).toEqual([]);

      const decided = await client.decideAppeal(
        '81111111-1111-4111-8111-111111111111',
        { decision: 'APPROVE_OVERTURN', reasonCode: 'VERIFIED_OWNER' },
      );
      expect(decided.status).toBe('OVERTURNED');

      const loc = await client.updateLocality(
        'a1111111-1111-4111-8111-111111111111',
        { enabledForSelling: true, boundary: KOCHI_ERNAKULAM_DEFAULT_POLYGON },
      );
      expect(loc.enabledForSelling).toBe(true);

      const mcp = await client.getMcpUsage();
      expect(mcp.totalCalls24h).toBe(500);
    });
  });
});
