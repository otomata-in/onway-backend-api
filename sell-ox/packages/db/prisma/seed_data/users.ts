import crypto from 'node:crypto';
import type {
  AuthProvider,
  Language,
  McpScope,
  QuotaTier,
  UserRole,
  VerificationStatus,
  VerificationType,
} from '@prisma/client';
import { LOCALITY_BY_SLUG, seedUuid } from './localities.js';

export interface SeedUserDef {
  readonly id: string;
  readonly slug: string;
  readonly phoneE164: string;
  readonly email: string;
  readonly displayName: string;
  readonly bio: string;
  readonly avatarUrl: string | null;
  readonly role: UserRole;
  readonly language: Language;
  readonly preferredModeKey: string;
  readonly homeLocalitySlug: string;
  readonly homeLocalityId: string;
  readonly isDealer: boolean;
  readonly quotaTier: QuotaTier;
  readonly phoneVerified: boolean;
  readonly emailVerified: boolean;
  readonly govtIdVerified: boolean;
  readonly dealerGstVerified: boolean;
  readonly ratingAvg: number;
  readonly ratingCount: number;
  readonly soldCount: number;
  readonly responseTimeMedianS: number;
  readonly responseRatePct: number;
  readonly trustScore: number;
  readonly quietHours: {
    readonly enabled: boolean;
    readonly startHour: number;
    readonly endHour: number;
    readonly tz: 'Asia/Kolkata';
  } | null;
}

export interface SeedVerificationDef {
  readonly id: string;
  readonly userId: string;
  readonly type: VerificationType;
  readonly status: VerificationStatus;
  readonly providerRef: string;
  readonly maskedTarget: string;
}

export interface SeedAuthIdentityDef {
  readonly id: string;
  readonly userId: string;
  readonly provider: AuthProvider;
  readonly providerSub: string;
  readonly identifier: string;
}

export interface SeedMcpClientDef {
  readonly id: string;
  readonly clientId: string;
  readonly name: string;
  readonly description: string;
  readonly redirectUris: readonly string[];
  readonly allowedScopes: readonly McpScope[];
  readonly isFirstParty: boolean;
}

export interface SeedApiTokenDef {
  readonly id: string;
  readonly userId: string;
  readonly name: string;
  readonly tokenPrefix: string;
  readonly tokenHash: string;
  readonly scopes: readonly McpScope[];
  readonly quotaTier: QuotaTier;
  readonly expiresAt: Date;
}

function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

function maskPhone(phoneE164: string): string {
  return `+91 ******${phoneE164.slice(-4)}`;
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  const first = (local ?? 'u')[0] ?? 'u';
  return `${first}***@${domain ?? 'sellox.dev'}`;
}

const RAW_USERS: ReadonlyArray<Omit<SeedUserDef, 'id' | 'homeLocalityId'>> = [
  {
    slug: 'anjali',
    phoneE164: '+919447100101',
    email: 'anjali.nair@sellox.dev',
    displayName: 'Anjali Nair',
    bio: 'Product designer at Technopark Phase 1. Upgrading home & workspace gear.',
    avatarUrl: 'https://cdn.sellox.app/avatars/anjali.webp',
    role: 'USER',
    language: 'en',
    preferredModeKey: 'gadgets',
    homeLocalitySlug: 'kazhakkoottam',
    isDealer: false,
    quotaTier: 'FREE',
    phoneVerified: true,
    emailVerified: true,
    govtIdVerified: false,
    dealerGstVerified: false,
    ratingAvg: 4.9,
    ratingCount: 7,
    soldCount: 5,
    responseTimeMedianS: 180,
    responseRatePct: 96,
    trustScore: 86,
    quietHours: { enabled: true, startHour: 22, endHour: 7, tz: 'Asia/Kolkata' },
  },
  {
    slug: 'rahul',
    phoneE164: '+919447100102',
    email: 'rahul.menon@sellox.dev',
    displayName: 'Rahul Menon',
    bio: 'Staff engineer & real-estate researcher exploring plots around Kazhakkoottam.',
    avatarUrl: 'https://cdn.sellox.app/avatars/rahul.webp',
    role: 'USER',
    language: 'en',
    preferredModeKey: 'real_estate',
    homeLocalitySlug: 'technopark-phase-1',
    isDealer: false,
    quotaTier: 'PRO',
    phoneVerified: true,
    emailVerified: true,
    govtIdVerified: true,
    dealerGstVerified: false,
    ratingAvg: 4.8,
    ratingCount: 11,
    soldCount: 8,
    responseTimeMedianS: 120,
    responseRatePct: 98,
    trustScore: 92,
    quietHours: null,
  },
  {
    slug: 'lakshmi',
    phoneE164: '+919447100103',
    email: 'lakshmi.pillai@sellox.dev',
    displayName: 'ലക്ഷ്മി പിള്ള (Lakshmi Pillai)',
    bio: 'ശ്രീകാര്യം സ്വദേശിനി — വീട്ടുപകരണങ്ങളും ഫർണിച്ചറും വിൽപ്പനയ്ക്ക്.',
    avatarUrl: 'https://cdn.sellox.app/avatars/lakshmi.webp',
    role: 'USER',
    language: 'ml',
    preferredModeKey: 'appliances',
    homeLocalitySlug: 'sreekaryam',
    isDealer: false,
    quotaTier: 'FREE',
    phoneVerified: true,
    emailVerified: false,
    govtIdVerified: false,
    dealerGstVerified: false,
    ratingAvg: 4.7,
    ratingCount: 6,
    soldCount: 4,
    responseTimeMedianS: 340,
    responseRatePct: 91,
    trustScore: 81,
    quietHours: { enabled: true, startHour: 21, endHour: 6, tz: 'Asia/Kolkata' },
  },
  {
    slug: 'faisal',
    phoneE164: '+919447100104',
    email: 'faisal.motors@sellox.dev',
    displayName: 'Faisal Rahman Motors',
    bio: 'Certified pre-owned two-wheelers & hatchbacks in Pattom and Kesavadasapuram.',
    avatarUrl: 'https://cdn.sellox.app/avatars/faisal.webp',
    role: 'USER',
    language: 'en',
    preferredModeKey: 'motors',
    homeLocalitySlug: 'pattom',
    isDealer: true,
    quotaTier: 'PRO',
    phoneVerified: true,
    emailVerified: true,
    govtIdVerified: true,
    dealerGstVerified: true,
    ratingAvg: 4.8,
    ratingCount: 28,
    soldCount: 34,
    responseTimeMedianS: 95,
    responseRatePct: 99,
    trustScore: 94,
    quietHours: null,
  },
  {
    slug: 'suresh',
    phoneE164: '+919447100105',
    email: 'suresh.realty@sellox.dev',
    displayName: 'Suresh Varma Properties',
    bio: 'Clear-title residential plots & villas across Kazhakkoottam, Kariavattom & Sreekaryam.',
    avatarUrl: 'https://cdn.sellox.app/avatars/suresh.webp',
    role: 'USER',
    language: 'en',
    preferredModeKey: 'real_estate',
    homeLocalitySlug: 'kariavattom',
    isDealer: true,
    quotaTier: 'PRO',
    phoneVerified: true,
    emailVerified: true,
    govtIdVerified: true,
    dealerGstVerified: true,
    ratingAvg: 4.6,
    ratingCount: 19,
    soldCount: 21,
    responseTimeMedianS: 210,
    responseRatePct: 95,
    trustScore: 90,
    quietHours: null,
  },
  {
    slug: 'meera',
    phoneE164: '+919447100106',
    email: 'meera.krishnan@sellox.dev',
    displayName: 'Meera Krishnan',
    bio: 'Architect in Kulathoor curating solid teak furniture & studio decor.',
    avatarUrl: 'https://cdn.sellox.app/avatars/meera.webp',
    role: 'USER',
    language: 'ml',
    preferredModeKey: 'furniture',
    homeLocalitySlug: 'kulathoor',
    isDealer: false,
    quotaTier: 'FREE',
    phoneVerified: true,
    emailVerified: true,
    govtIdVerified: false,
    dealerGstVerified: false,
    ratingAvg: 5.0,
    ratingCount: 5,
    soldCount: 5,
    responseTimeMedianS: 240,
    responseRatePct: 94,
    trustScore: 87,
    quietHours: null,
  },
  {
    slug: 'arun',
    phoneE164: '+919447100107',
    email: 'arun.das@sellox.dev',
    displayName: 'Arun Das',
    bio: 'DevOps engineer at TP3 — selling well-maintained Apple & audio gear.',
    avatarUrl: 'https://cdn.sellox.app/avatars/arun.webp',
    role: 'USER',
    language: 'en',
    preferredModeKey: 'gadgets',
    homeLocalitySlug: 'technopark-phase-3',
    isDealer: false,
    quotaTier: 'FREE',
    phoneVerified: true,
    emailVerified: true,
    govtIdVerified: false,
    dealerGstVerified: false,
    ratingAvg: 4.9,
    ratingCount: 8,
    soldCount: 6,
    responseTimeMedianS: 150,
    responseRatePct: 97,
    trustScore: 88,
    quietHours: null,
  },
  {
    slug: 'nisha',
    phoneE164: '+919447100108',
    email: 'nisha.moderator@sellox.app',
    displayName: 'Nisha Thomas',
    bio: 'Sell-Ox Trust & Safety Moderator — Kerala Operations.',
    avatarUrl: 'https://cdn.sellox.app/avatars/nisha.webp',
    role: 'MODERATOR',
    language: 'en',
    preferredModeKey: 'all',
    homeLocalitySlug: 'kowdiar',
    isDealer: false,
    quotaTier: 'PRO',
    phoneVerified: true,
    emailVerified: true,
    govtIdVerified: true,
    dealerGstVerified: false,
    ratingAvg: 5.0,
    ratingCount: 2,
    soldCount: 1,
    responseTimeMedianS: 90,
    responseRatePct: 100,
    trustScore: 98,
    quietHours: null,
  },
  {
    slug: 'admin',
    phoneE164: '+919447100109',
    email: 'admin@sellox.app',
    displayName: 'Admin Sell-Ox',
    bio: 'Sell-Ox Platform Governance & Administration.',
    avatarUrl: null,
    role: 'ADMIN',
    language: 'en',
    preferredModeKey: 'all',
    homeLocalitySlug: 'vazhuthacaud',
    isDealer: false,
    quotaTier: 'PRO',
    phoneVerified: true,
    emailVerified: true,
    govtIdVerified: true,
    dealerGstVerified: false,
    ratingAvg: 5.0,
    ratingCount: 1,
    soldCount: 0,
    responseTimeMedianS: 60,
    responseRatePct: 100,
    trustScore: 100,
    quietHours: null,
  },
  {
    slug: 'deepak',
    phoneE164: '+919447100110',
    email: 'deepak.kurup@sellox.dev',
    displayName: 'Deepak Kurup',
    bio: 'Resident doctor near Ulloor Medical College.',
    avatarUrl: null,
    role: 'USER',
    language: 'en',
    preferredModeKey: 'motors',
    homeLocalitySlug: 'ulloor',
    isDealer: false,
    quotaTier: 'FREE',
    phoneVerified: true,
    emailVerified: true,
    govtIdVerified: false,
    dealerGstVerified: false,
    ratingAvg: 4.5,
    ratingCount: 4,
    soldCount: 3,
    responseTimeMedianS: 420,
    responseRatePct: 88,
    trustScore: 79,
    quietHours: null,
  },
  {
    slug: 'sreeja',
    phoneE164: '+919447100111',
    email: 'sreeja.mohan@sellox.dev',
    displayName: 'ശ്രീജ മോഹൻ (Sreeja Mohan)',
    bio: 'പോങ്ങുംമൂട് — വീട്ടുപകരണങ്ങളും പുസ്തകങ്ങളും.',
    avatarUrl: null,
    role: 'USER',
    language: 'ml',
    preferredModeKey: 'furniture',
    homeLocalitySlug: 'pongumoodu',
    isDealer: false,
    quotaTier: 'FREE',
    phoneVerified: true,
    emailVerified: false,
    govtIdVerified: false,
    dealerGstVerified: false,
    ratingAvg: 4.8,
    ratingCount: 4,
    soldCount: 3,
    responseTimeMedianS: 300,
    responseRatePct: 90,
    trustScore: 80,
    quietHours: null,
  },
  {
    slug: 'vishnu',
    phoneE164: '+919447100112',
    email: 'vishnu.prasad@sellox.dev',
    displayName: 'Vishnu Prasad',
    bio: 'Civil contractor & plot owner in Kaniyapuram.',
    avatarUrl: null,
    role: 'USER',
    language: 'en',
    preferredModeKey: 'real_estate',
    homeLocalitySlug: 'kaniyapuram',
    isDealer: false,
    quotaTier: 'FREE',
    phoneVerified: true,
    emailVerified: true,
    govtIdVerified: false,
    dealerGstVerified: false,
    ratingAvg: 4.4,
    ratingCount: 5,
    soldCount: 4,
    responseTimeMedianS: 390,
    responseRatePct: 86,
    trustScore: 76,
    quietHours: null,
  },
  {
    slug: 'divya',
    phoneE164: '+919447100113',
    email: 'divya.raj@sellox.dev',
    displayName: 'Divya Raj',
    bio: 'QA Lead at Infosys Campus (TP2). Selling gently used gadgets & appliances.',
    avatarUrl: null,
    role: 'USER',
    language: 'en',
    preferredModeKey: 'gadgets',
    homeLocalitySlug: 'technopark-phase-2',
    isDealer: false,
    quotaTier: 'FREE',
    phoneVerified: true,
    emailVerified: true,
    govtIdVerified: false,
    dealerGstVerified: false,
    ratingAvg: 4.9,
    ratingCount: 6,
    soldCount: 5,
    responseTimeMedianS: 175,
    responseRatePct: 95,
    trustScore: 85,
    quietHours: null,
  },
  {
    slug: 'harish',
    phoneE164: '+919447100114',
    email: 'harish.babu@sellox.dev',
    displayName: 'ഹരീഷ് ബാബു (Harish Babu)',
    bio: 'ആറ്റിങ്ങൽ — കാറുകളും ബൈക്കുകളും.',
    avatarUrl: null,
    role: 'USER',
    language: 'ml',
    preferredModeKey: 'motors',
    homeLocalitySlug: 'attingal',
    isDealer: false,
    quotaTier: 'FREE',
    phoneVerified: true,
    emailVerified: false,
    govtIdVerified: false,
    dealerGstVerified: false,
    ratingAvg: 4.3,
    ratingCount: 3,
    soldCount: 2,
    responseTimeMedianS: 480,
    responseRatePct: 84,
    trustScore: 72,
    quietHours: null,
  },
  {
    slug: 'kavya',
    phoneE164: '+919447100115',
    email: 'kavya.suresh@sellox.dev',
    displayName: 'Kavya Suresh',
    bio: 'Boutique studio manager near Thampanoor Central.',
    avatarUrl: null,
    role: 'USER',
    language: 'en',
    preferredModeKey: 'appliances',
    homeLocalitySlug: 'thampanoor',
    isDealer: false,
    quotaTier: 'FREE',
    phoneVerified: true,
    emailVerified: true,
    govtIdVerified: false,
    dealerGstVerified: false,
    ratingAvg: 4.7,
    ratingCount: 4,
    soldCount: 3,
    responseTimeMedianS: 260,
    responseRatePct: 92,
    trustScore: 82,
    quietHours: null,
  },
  {
    slug: 'rohan',
    phoneE164: '+919447100116',
    email: 'rohan.mathew@sellox.dev',
    displayName: 'Rohan Mathew',
    bio: 'Homestay host in Kovalam upgrading resort furniture & AC units.',
    avatarUrl: null,
    role: 'USER',
    language: 'en',
    preferredModeKey: 'furniture',
    homeLocalitySlug: 'kovalam',
    isDealer: false,
    quotaTier: 'FREE',
    phoneVerified: true,
    emailVerified: true,
    govtIdVerified: false,
    dealerGstVerified: false,
    ratingAvg: 4.6,
    ratingCount: 5,
    soldCount: 4,
    responseTimeMedianS: 310,
    responseRatePct: 89,
    trustScore: 78,
    quietHours: null,
  },
];

export const SEED_USERS: readonly SeedUserDef[] = RAW_USERS.map((u) => {
  const loc = LOCALITY_BY_SLUG.get(u.homeLocalitySlug);
  if (!loc) {
    throw new Error(`Missing home locality '${u.homeLocalitySlug}' for user '${u.slug}'`);
  }
  return {
    ...u,
    id: seedUuid(`user:${u.slug}`),
    homeLocalityId: loc.id,
  };
});

export const USER_BY_SLUG: ReadonlyMap<string, SeedUserDef> = new Map(
  SEED_USERS.map((u) => [u.slug, u]),
);

export const SEED_AUTH_IDENTITIES: readonly SeedAuthIdentityDef[] = SEED_USERS.flatMap((u) => {
  const identities: SeedAuthIdentityDef[] = [
    {
      id: seedUuid(`auth_identity:phone:${u.slug}`),
      userId: u.id,
      provider: 'PHONE',
      providerSub: u.phoneE164,
      identifier: u.phoneE164,
    },
  ];
  if (u.emailVerified) {
    identities.push({
      id: seedUuid(`auth_identity:google:${u.slug}`),
      userId: u.id,
      provider: 'GOOGLE',
      providerSub: `google-oauth2|sellox-seed-${u.slug}`,
      identifier: u.email,
    });
  }
  return identities;
});

export const SEED_VERIFICATIONS: readonly SeedVerificationDef[] = SEED_USERS.flatMap((u) => {
  const items: SeedVerificationDef[] = [];
  if (u.phoneVerified) {
    items.push({
      id: seedUuid(`verification:phone:${u.slug}`),
      userId: u.id,
      type: 'PHONE',
      status: 'VERIFIED',
      providerRef: `otp_verified_${u.slug}`,
      maskedTarget: maskPhone(u.phoneE164),
    });
  }
  if (u.emailVerified) {
    items.push({
      id: seedUuid(`verification:email:${u.slug}`),
      userId: u.id,
      type: 'EMAIL',
      status: 'VERIFIED',
      providerRef: `email_verified_${u.slug}`,
      maskedTarget: maskEmail(u.email),
    });
  }
  if (u.govtIdVerified) {
    items.push({
      id: seedUuid(`verification:govtid:${u.slug}`),
      userId: u.id,
      type: 'GOVT_ID',
      status: 'VERIFIED',
      providerRef: `digilocker_ref_${u.slug}`,
      maskedTarget: 'DIGILOCKER-XXXX',
    });
  }
  if (u.dealerGstVerified) {
    items.push({
      id: seedUuid(`verification:gst:${u.slug}`),
      userId: u.id,
      type: 'DEALER_GST',
      status: 'VERIFIED',
      providerRef: `gstin_kerala_ref_${u.slug}`,
      maskedTarget: '32XXXXX0000X1Z5',
    });
  }
  return items;
});

export const SEED_MCP_CLIENTS: readonly SeedMcpClientDef[] = [
  {
    id: seedUuid('mcp_client:claude-desktop'),
    clientId: 'sellox-claude-desktop',
    name: 'Claude Desktop',
    description: 'Anthropic Claude Desktop local MCP integration',
    redirectUris: ['http://127.0.0.1:33418/oauth/callback'],
    allowedScopes: ['LISTINGS_READ', 'MARKET_READ', 'ACCOUNT_READ'],
    isFirstParty: false,
  },
  {
    id: seedUuid('mcp_client:sellox-assistant'),
    clientId: 'sellox-inapp-assistant',
    name: 'Sell-Ox In-App Assistant',
    description: 'First-party bilingual Sell-Ox discovery & valuation assistant',
    redirectUris: ['sellox://oauth/callback'],
    allowedScopes: [
      'LISTINGS_READ',
      'MARKET_READ',
      'ACCOUNT_READ',
      'LISTINGS_WRITE',
      'ALERTS_WRITE',
      'OFFERS_WRITE',
      'CHATS_READ',
      'CHATS_WRITE',
    ],
    isFirstParty: true,
  },
];

// Deterministic local dev PAT tokens hashed via SHA-256 before persistence (00 D-20, AGENTS.md §4)
const RAHUL_DEV_PAT_RAW = 'sx_pat_7f3k9m2p4q8r1t5v6w0x2y4z8a1b3c5d';
const ANJALI_DEV_PAT_RAW = 'sx_pat_4b8n1q7v3x9z2c6f0h5j8k1m4p7r0t3w';
const FAISAL_DEV_PAT_RAW = 'sx_pat_9d2g5j8m1p4s7v0y3b6e9h2k5n8q1t4z';

export const SEED_API_TOKENS: readonly SeedApiTokenDef[] = [
  {
    id: seedUuid('api_token:rahul-claude-pat'),
    userId: USER_BY_SLUG.get('rahul')!.id,
    name: 'Rahul Claude Desktop (Read-Only)',
    tokenPrefix: RAHUL_DEV_PAT_RAW.slice(0, 10),
    tokenHash: sha256Hex(RAHUL_DEV_PAT_RAW),
    scopes: ['LISTINGS_READ', 'MARKET_READ', 'ACCOUNT_READ'],
    quotaTier: 'PRO',
    expiresAt: new Date('2027-12-31T23:59:59.000Z'),
  },
  {
    id: seedUuid('api_token:anjali-cursor-pat'),
    userId: USER_BY_SLUG.get('anjali')!.id,
    name: 'Anjali Research PAT',
    tokenPrefix: ANJALI_DEV_PAT_RAW.slice(0, 10),
    tokenHash: sha256Hex(ANJALI_DEV_PAT_RAW),
    scopes: ['LISTINGS_READ', 'MARKET_READ'],
    quotaTier: 'FREE',
    expiresAt: new Date('2027-12-31T23:59:59.000Z'),
  },
  {
    id: seedUuid('api_token:faisal-dealer-pat'),
    userId: USER_BY_SLUG.get('faisal')!.id,
    name: 'Faisal Motors Inventory Analytics PAT',
    tokenPrefix: FAISAL_DEV_PAT_RAW.slice(0, 10),
    tokenHash: sha256Hex(FAISAL_DEV_PAT_RAW),
    scopes: ['LISTINGS_READ', 'MARKET_READ', 'ACCOUNT_READ'],
    quotaTier: 'PRO',
    expiresAt: new Date('2027-12-31T23:59:59.000Z'),
  },
];
