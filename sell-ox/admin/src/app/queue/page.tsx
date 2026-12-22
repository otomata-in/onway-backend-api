import type { ModerationQueueItemDto } from '@sellox/contracts';
import { ModerationQueueWorkbench } from '../../components/moderation/ModerationQueueWorkbench';
import {
  buildDuplicatePhotoClusterDiffs,
  type PhashListingCandidate,
} from '../../components/moderation/moderationWorkbenchModel';
import type { AdminActorIdentity } from '../../lib/authGuard';

const DEMO_MODERATOR: AdminActorIdentity = {
  userId: '22222222-2222-4222-8222-222222222222',
  displayName: 'Moderator Anjali',
  role: 'MODERATOR',
};

const SAMPLE_QUEUE_ITEMS: readonly ModerationQueueItemDto[] = [
  {
    listing: {
      id: '31111111-1111-4111-8111-111111111111',
      publicCode: 'SX-KOC-9042',
      modeKey: 'gadgets',
      categoryKey: 'gadgets.mobile',
      listingType: 'SALE',
      status: 'PENDING_REVIEW',
      title: 'iPhone 15 Pro 256GB Natural Titanium Sealed',
      priceInr: 48000,
      localityName: 'Edappally',
      district: 'Ernakulam',
      publicLocation: { lat: 10.0261, lng: 76.3125 },
      thumbnailUrl: 'https://cdn.sellox.app/listings/sx-koc-9042.webp',
      isPromoted: false,
      publishedAt: null,
      createdAt: '2026-12-22T12:00:00.000Z',
    },
    seller: {
      id: '41111111-1111-4111-8111-111111111111',
      displayName: 'QuickFlip Electronics',
      status: 'ACTIVE',
      trustScore: 28,
      strikeCount60d: 2,
      verifications: ['PHONE'],
      createdAt: '2026-12-20T09:00:00.000Z',
    },
    priorityScore: 239,
    highestRiskScore: 92,
    riskLevel: 'HIGH',
    openReportCount: 2,
    verifiedReportCount: 1,
    hasOpenAppeal: false,
    riskSignals: [
      {
        id: '51111111-1111-4111-8111-111111111111',
        signalType: 'DUPLICATE_PHOTO',
        riskLevel: 'HIGH',
        score: 92,
        details: { pHashHex: 'f0e1d2c3b4a59687', minHammingBits: 2 },
        createdAt: '2026-12-22T12:01:00.000Z',
      },
    ],
    openReports: [
      {
        id: '61111111-1111-4111-8111-111111111111',
        reporterId: '71111111-1111-4111-8111-111111111111',
        reason: 'SCAM',
        details: 'Stolen photo from verified Pattom seller asking UPI advance',
        status: 'OPEN',
        createdAt: '2026-12-22T12:15:00.000Z',
      },
    ],
    queuedSince: '2026-12-22T12:01:00.000Z',
  },
];

const SAMPLE_CANDIDATES: readonly PhashListingCandidate[] = [
  {
    listingId: '32222222-2222-4222-8222-222222222222',
    publicCode: 'SX-TVM-4410',
    title: 'iPhone 15 Pro 256GB — Original Bill & Box',
    sellerId: '42222222-2222-4222-8222-222222222222',
    sellerDisplayName: 'Rahul Nair (ID Verified)',
    status: 'ACTIVE',
    pHashHex: 'f0e1d2c3b4a59682',
    thumbnailUrl: 'https://cdn.sellox.app/listings/sx-tvm-4410.webp',
    createdAt: '2026-12-18T10:30:00.000Z',
  },
];

export default function ModerationQueuePage() {
  const firstItem = SAMPLE_QUEUE_ITEMS[0];
  const sourcePhash = 'f0e1d2c3b4a59687';
  const duplicateMatches = firstItem
    ? buildDuplicatePhotoClusterDiffs({
        sourceListingId: firstItem.listing.id,
        sourceSellerId: firstItem.seller.id,
        sourcePhashHex: sourcePhash,
        candidates: SAMPLE_CANDIDATES,
      })
    : [];

  return (
    <ModerationQueueWorkbench
      actor={DEMO_MODERATOR}
      items={SAMPLE_QUEUE_ITEMS}
      selectedListingPhashHex={sourcePhash}
      duplicateMatches={duplicateMatches}
    />
  );
}
