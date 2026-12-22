import { describe, expect, it } from 'vitest';
import {
  ERROR_CATALOGS,
  ERROR_MESSAGES_EN,
  ERROR_MESSAGES_ML,
  ERROR_TEMPLATES_EN,
  ERROR_TEMPLATES_ML,
  I18N_ERROR_CODES,
  I18N_NOTIFICATION_TYPES,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_TEMPLATES,
  extractTemplatePlaceholders,
  formatLocalizedError,
  getErrorCatalog,
  interpolateTemplate,
  normalizeLanguage,
  renderNotificationTemplate,
  type I18nErrorCode,
  type I18nNotificationType,
} from '../src/i18n/index.js';

// Canonical sets from docs/00_FOUNDATION_DECISIONS.md §5 & §8
// (duplicated explicitly in test to guard against accidental drift without violating @sellox/config DAG boundary)
const CANONICAL_20_ERROR_CODES = [
  'VALIDATION_ERROR',
  'UNAUTHORIZED',
  'TOKEN_EXPIRED',
  'FORBIDDEN',
  'INSUFFICIENT_SCOPE',
  'NOT_FOUND',
  'CONFLICT',
  'LISTING_NOT_EDITABLE',
  'INVALID_STATE_TRANSITION',
  'OFFER_NOT_ALLOWED',
  'APPROVAL_REQUIRED',
  'PAYLOAD_TOO_LARGE',
  'UNSUPPORTED_MEDIA_TYPE',
  'RATE_LIMITED',
  'QUOTA_EXCEEDED',
  'OTP_INVALID',
  'OTP_EXPIRED',
  'OTP_TOO_MANY_ATTEMPTS',
  'UPSTREAM_UNAVAILABLE',
  'INTERNAL_ERROR',
] as const;

const CANONICAL_18_NOTIFICATION_TYPES = [
  'NEW_MATCH',
  'PRICE_DROP',
  'NEW_MESSAGE',
  'OFFER_RECEIVED',
  'OFFER_UPDATED',
  'VISIT_REQUESTED',
  'VISIT_UPDATED',
  'VISIT_REMINDER',
  'LISTING_EXPIRING',
  'LISTING_EXPIRED',
  'LISTING_APPROVED',
  'LISTING_REJECTED',
  'LISTING_SOLD_WATCHED',
  'AGENT_ACTION_PENDING',
  'AGENT_ACTION_RESULT',
  'REVIEW_RECEIVED',
  'SAFETY_ALERT',
  'SYSTEM',
] as const;

const MALAYALAM_UNICODE_REGEX = /[\u0D00-\u0D7F]/;

describe('@sellox/config/i18n — Bilingual Error & Notification Parity (P0-CNTR-03)', () => {
  describe('Error Catalogs (00 §8, 04 §1.5)', () => {
    it('covers all 20 canonical ErrorCodes with exact key parity across en and ml', () => {
      expect(I18N_ERROR_CODES).toHaveLength(20);
      expect(I18N_ERROR_CODES).toEqual(CANONICAL_20_ERROR_CODES);

      expect(Object.keys(ERROR_MESSAGES_EN).sort()).toEqual(
        [...CANONICAL_20_ERROR_CODES].sort(),
      );
      expect(Object.keys(ERROR_MESSAGES_ML).sort()).toEqual(
        [...CANONICAL_20_ERROR_CODES].sort(),
      );
      expect(Object.keys(ERROR_TEMPLATES_EN).sort()).toEqual(
        [...CANONICAL_20_ERROR_CODES].sort(),
      );
      expect(Object.keys(ERROR_TEMPLATES_ML).sort()).toEqual(
        [...CANONICAL_20_ERROR_CODES].sort(),
      );
    });

    it('provides non-empty natural English & Malayalam messages with identical placeholder sets', () => {
      for (const code of CANONICAL_20_ERROR_CODES) {
        const enMsg = ERROR_MESSAGES_EN[code];
        const mlMsg = ERROR_MESSAGES_ML[code];

        expect(enMsg.trim().length, `en message empty for ${code}`).toBeGreaterThan(8);
        expect(mlMsg.trim().length, `ml message empty for ${code}`).toBeGreaterThan(8);
        expect(enMsg).not.toEqual(mlMsg);
        expect(
          MALAYALAM_UNICODE_REGEX.test(mlMsg),
          `Expected Malayalam Unicode script in ERROR_MESSAGES_ML.${code}`,
        ).toBe(true);

        // Standalone default error messages must have zero unresolved {{...}} placeholders
        expect(extractTemplatePlaceholders(enMsg)).toEqual([]);
        expect(extractTemplatePlaceholders(mlMsg)).toEqual([]);

        // Parameterized templates must have non-empty identical {{...}} placeholder sets in en and ml
        const enTpl = ERROR_TEMPLATES_EN[code];
        const mlTpl = ERROR_TEMPLATES_ML[code];
        const enPlaceholders = extractTemplatePlaceholders(enTpl);
        const mlPlaceholders = extractTemplatePlaceholders(mlTpl);

        expect(
          enPlaceholders.length,
          `Expected at least one placeholder in ERROR_TEMPLATES_EN.${code}`,
        ).toBeGreaterThan(0);
        expect(
          mlPlaceholders,
          `Placeholder mismatch on ERROR_TEMPLATES for ${code}`,
        ).toEqual(enPlaceholders);
        expect(
          MALAYALAM_UNICODE_REGEX.test(mlTpl),
          `Expected Malayalam Unicode script in ERROR_TEMPLATES_ML.${code}`,
        ).toBe(true);
      }
    });

    it('interpolates {{placeholder}} variables in formatLocalizedError and falls back cleanly without vars', () => {
      expect(formatLocalizedError('OTP_INVALID', 'en')).toBe(
        ERROR_MESSAGES_EN.OTP_INVALID,
      );
      expect(formatLocalizedError('OTP_INVALID', 'ml')).toBe(
        ERROR_MESSAGES_ML.OTP_INVALID,
      );

      const enOtp = formatLocalizedError('OTP_INVALID', 'en', {
        remainingAttempts: 2,
      });
      const mlOtp = formatLocalizedError('OTP_INVALID', 'ml', {
        remainingAttempts: 2,
      });

      expect(enOtp).toContain('2');
      expect(enOtp).not.toContain('{{');
      expect(mlOtp).toContain('2');
      expect(mlOtp).not.toContain('{{');
      expect(MALAYALAM_UNICODE_REGEX.test(mlOtp)).toBe(true);

      const mlRate = formatLocalizedError('RATE_LIMITED', 'ml-IN', {
        retryAfterSec: 45,
      });
      expect(mlRate).toContain('45');
      expect(MALAYALAM_UNICODE_REGEX.test(mlRate)).toBe(true);

      // Unknown runtime code safely degrades to INTERNAL_ERROR without crashing error serializer
      const fallback = formatLocalizedError(
        'UNEXPECTED_CODE' as I18nErrorCode,
        'ml',
      );
      expect(fallback).toBe(ERROR_MESSAGES_ML.INTERNAL_ERROR);
    });

    it('normalizes Accept-Language headers and exposes getErrorCatalog', () => {
      expect(normalizeLanguage(undefined)).toBe('en');
      expect(normalizeLanguage(null)).toBe('en');
      expect(normalizeLanguage('en-IN,en;q=0.9')).toBe('en');
      expect(normalizeLanguage('ml')).toBe('ml');
      expect(normalizeLanguage('ml-IN,ml;q=0.9,en;q=0.8')).toBe('ml');
      expect(normalizeLanguage('ML_IN')).toBe('ml');
      expect(normalizeLanguage('hi-IN')).toBe('en');

      expect(getErrorCatalog('ml')).toBe(ERROR_CATALOGS.ml);
      expect(getErrorCatalog('en')).toBe(ERROR_CATALOGS.en);
    });
  });

  describe('Notification Template Registry (00 §5, 04 §6)', () => {
    it('covers all 18 canonical NotificationTypes with valid channels, deepLinks, and quiet-hours flags', () => {
      expect(I18N_NOTIFICATION_TYPES).toHaveLength(18);
      expect(I18N_NOTIFICATION_TYPES).toEqual(CANONICAL_18_NOTIFICATION_TYPES);
      expect(Object.keys(NOTIFICATION_TEMPLATES).sort()).toEqual(
        [...CANONICAL_18_NOTIFICATION_TYPES].sort(),
      );

      for (const type of CANONICAL_18_NOTIFICATION_TYPES) {
        const tpl = NOTIFICATION_TEMPLATES[type];
        expect(tpl.type).toBe(type);
        expect(NOTIFICATION_CHANNELS).toContain(tpl.channel);
        expect(tpl.deepLink.startsWith('sellox://')).toBe(true);
        expect(tpl.collapseKey.trim().length).toBeGreaterThan(3);
        expect(typeof tpl.bypassQuietHours).toBe('boolean');
      }

      // Spot-check quiet hours urgency classification per 04 §6
      expect(NOTIFICATION_TEMPLATES.NEW_MESSAGE.bypassQuietHours).toBe(true);
      expect(NOTIFICATION_TEMPLATES.OFFER_RECEIVED.bypassQuietHours).toBe(true);
      expect(NOTIFICATION_TEMPLATES.SAFETY_ALERT.bypassQuietHours).toBe(true);
      expect(NOTIFICATION_TEMPLATES.AGENT_ACTION_PENDING.bypassQuietHours).toBe(true);
      expect(NOTIFICATION_TEMPLATES.NEW_MATCH.bypassQuietHours).toBe(false);
      expect(NOTIFICATION_TEMPLATES.PRICE_DROP.bypassQuietHours).toBe(false);
      expect(NOTIFICATION_TEMPLATES.LISTING_EXPIRING.bypassQuietHours).toBe(false);
    });

    it('enforces 100% identical {{...}} placeholder sets and natural Malayalam copy across all 18 templates', () => {
      for (const type of CANONICAL_18_NOTIFICATION_TYPES) {
        const tpl = NOTIFICATION_TEMPLATES[type];

        expect(tpl.title.en.trim().length).toBeGreaterThan(0);
        expect(tpl.title.ml.trim().length).toBeGreaterThan(0);
        expect(tpl.body.en.trim().length).toBeGreaterThan(0);
        expect(tpl.body.ml.trim().length).toBeGreaterThan(0);
        expect(tpl.ctaLabel.en.trim().length).toBeGreaterThan(0);
        expect(tpl.ctaLabel.ml.trim().length).toBeGreaterThan(0);

        // CTA label in ml always contains genuine Malayalam script
        expect(
          MALAYALAM_UNICODE_REGEX.test(tpl.ctaLabel.ml),
          `Expected Malayalam script in ctaLabel.ml for ${type}`,
        ).toBe(true);

        // For types whose title/body are not pure variable pass-throughs (NEW_MESSAGE title, SYSTEM title/body, AGENT_ACTION_RESULT body),
        // assert genuine Malayalam script in title.ml or body.ml
        if (type !== 'NEW_MESSAGE' && type !== 'SYSTEM') {
          expect(
            MALAYALAM_UNICODE_REGEX.test(tpl.title.ml) ||
              MALAYALAM_UNICODE_REGEX.test(tpl.body.ml),
            `Expected Malayalam script in title.ml or body.ml for ${type}`,
          ).toBe(true);
        }

        expect(
          extractTemplatePlaceholders(tpl.title.ml),
          `Title placeholder mismatch for ${type}`,
        ).toEqual(extractTemplatePlaceholders(tpl.title.en));

        expect(
          extractTemplatePlaceholders(tpl.body.ml),
          `Body placeholder mismatch for ${type}`,
        ).toEqual(extractTemplatePlaceholders(tpl.body.en));

        expect(
          extractTemplatePlaceholders(tpl.ctaLabel.ml),
          `CTA placeholder mismatch for ${type}`,
        ).toEqual(extractTemplatePlaceholders(tpl.ctaLabel.en));
      }
    });

    it('renders complete bilingual notification payloads and supports *Ml variable overrides', () => {
      const priceDropVars = {
        dropPct: 10,
        title: '2021 Honda Activa 6G',
        newPrice: '₹54,000',
        oldPrice: '₹60,000',
        listingId: 'b1c2d3e4-f5a6-47b8-9c0d-1e2f3a4b5c6d',
      };

      const renderedEn = renderNotificationTemplate('PRICE_DROP', 'en', priceDropVars);
      expect(renderedEn).toEqual({
        type: 'PRICE_DROP',
        language: 'en',
        channel: 'alerts',
        title: 'Price dropped 10%',
        body: '2021 Honda Activa 6G is now ₹54,000 (was ₹60,000)',
        ctaLabel: 'Check Deal',
        deepLink: 'sellox://listing/b1c2d3e4-f5a6-47b8-9c0d-1e2f3a4b5c6d',
        collapseKey: 'price_b1c2d3e4-f5a6-47b8-9c0d-1e2f3a4b5c6d',
        bypassQuietHours: false,
      });

      const renderedMl = renderNotificationTemplate('PRICE_DROP', 'ml', priceDropVars);
      expect(renderedMl.language).toBe('ml');
      expect(renderedMl.title).toBe('വില 10% കുറഞ്ഞു');
      expect(renderedMl.body).toBe('2021 Honda Activa 6G ഇപ്പോൾ ₹54,000 (മുൻപ് ₹60,000)');
      expect(renderedMl.ctaLabel).toBe('വില കാണുക');
      expect(renderedMl.deepLink).toBe(
        'sellox://listing/b1c2d3e4-f5a6-47b8-9c0d-1e2f3a4b5c6d',
      );

      // Verify *Ml compatibility when worker job payload supplies both statusLabel and statusLabelMl
      const offerMl = renderNotificationTemplate('OFFER_UPDATED', 'ml', {
        statusLabel: 'accepted',
        statusLabelMl: 'സ്വീകരിച്ചു',
        listingTitle: 'iPhone 15 Pro',
        amountFormatted: '₹78,000',
        actorName: 'Anjali',
        conversationId: 'c1d2e3f4-0000-4000-8000-000000000010',
      });
      expect(offerMl.title).toBe('ഓഫർ സ്വീകരിച്ചു');
      expect(offerMl.deepLink).toBe(
        'sellox://deals/c1d2e3f4-0000-4000-8000-000000000010',
      );

      // Preserves unreplaced token when interpolateTemplate is called with partial vars
      expect(interpolateTemplate('Hello {{name}} {{missing}}', { name: 'Rahul' })).toBe(
        'Hello Rahul {{missing}}',
      );

      expect(() =>
        renderNotificationTemplate('BAD_TYPE' as I18nNotificationType, 'en'),
      ).toThrow(/Unknown NotificationType/);
    });
  });
});

