const { PrismaClient } = require('@prisma/client');

const PHOTO_POOLS = {
  Coastal: [
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800',
    'https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=800',
    'https://images.unsplash.com/photo-1544644181-1484b3fdfc62?w=800',
  ],
  Backwater: [
    'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=800',
    'https://images.unsplash.com/photo-1544644181-1484b3fdfc62?w=800',
    'https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=800',
  ],
  Waterfall: [
    'https://images.unsplash.com/photo-1546708973-b339540b5162?w=800',
    'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800',
    'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=800',
  ],
  Wildlife: [
    'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=800',
    'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800',
    'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=800',
  ],
  'Hill Station': [
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800',
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800',
    'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=800',
  ],
  Trek: [
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800',
    'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=800',
    'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=800',
  ],
  Viewpoint: [
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800',
    'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=800',
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800',
  ],
  Heritage: [
    'https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?w=800',
    'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=800',
    'https://images.unsplash.com/photo-1548013146-72479768bada?w=800',
    'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800',
  ],
  'UNESCO Heritage': [
    'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800',
    'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=800',
    'https://images.unsplash.com/photo-1548013146-72479768bada?w=800',
  ],
  Pilgrimage: [
    'https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?w=800',
    'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=800',
    'https://images.unsplash.com/photo-1548013146-72479768bada?w=800',
  ],
  Cultural: [
    'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=800',
    'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800',
    'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=800',
  ],
};

const DEFAULT_PHOTO_POOL = [
  'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800',
  'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800',
  'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=800',
];

const CURATOR_STYLE = {
  v: 1,
  theme: 'golden_summit',
  color: null,
  pattern: 'sunburst',
  shape: 'classic',
  emblem: 'peak',
  motion: 'shimmer',
  speed: 1,
};

function styleForCategory(category) {
  const emblemMap = {
    Coastal: 'anchor',
    Backwater: 'anchor',
    Waterfall: 'compass_rose',
    Wildlife: 'paw',
    'Hill Station': 'peak',
    Trek: 'peak',
    Viewpoint: 'compass',
    Heritage: 'star',
    'UNESCO Heritage': 'star',
    Pilgrimage: 'flame',
    Cultural: 'compass_rose',
  };
  const themeMap = {
    Coastal: 'midnight_tide',
    Backwater: 'emerald_trail',
    Waterfall: 'aurora',
    Wildlife: 'emerald_trail',
    'Hill Station': 'golden_summit',
    Trek: 'golden_summit',
    Viewpoint: 'golden_summit',
    Heritage: 'golden_summit',
    'UNESCO Heritage': 'golden_summit',
    Pilgrimage: 'desert_mirage',
    Cultural: 'crimson_charge',
  };
  return {
    v: 1,
    theme: themeMap[category] || 'golden_summit',
    color: null,
    pattern: 'sunburst',
    shape: 'classic',
    emblem: emblemMap[category] || 'peak',
    motion: 'shimmer',
    speed: 1,
  };
}

function resolvePhotoUrl(item, index) {
  if (item.photoUrl && item.photoUrl.startsWith('http')) {
    return item.photoUrl;
  }
  const pool = PHOTO_POOLS[item.category] || DEFAULT_PHOTO_POOL;
  return pool[index % pool.length];
}

function loadAllDatasets() {
  const keralaFiles = [
    './data/kerala_south',
    './data/kerala_central',
    './data/kerala_north',
    './data/kerala_malabar',
  ];
  const indiaFiles = [
    './data/india_south',
    './data/india_west',
    './data/india_north',
    './data/india_central_east',
    './data/india_northeast_islands',
  ];

  const keralaItems = keralaFiles.flatMap((mod) => require(mod));
  const indiaItems = indiaFiles.flatMap((mod) => require(mod));
  return [...keralaItems, ...indiaItems];
}

function validateItems(items) {
  const seenIds = new Set();
  const byDistrict = new Map();

  for (const item of items) {
    if (!item.id || seenIds.has(item.id)) {
      throw new Error(`Duplicate or missing id: ${item.id}`);
    }
    seenIds.add(item.id);

    if (!item.placeName || item.placeName.length > 120) {
      throw new Error(`Invalid placeName for ${item.id}`);
    }
    if (
      typeof item.latitude !== 'number' ||
      typeof item.longitude !== 'number' ||
      !Number.isFinite(item.latitude) ||
      !Number.isFinite(item.longitude)
    ) {
      throw new Error(`Invalid coordinates for ${item.id}`);
    }
    const key = `${item.state} :: ${item.district}`;
    byDistrict.set(key, (byDistrict.get(key) || 0) + 1);
  }
  return byDistrict;
}

async function seedMajorFlags(prismaClient) {
  const prisma = prismaClient || new PrismaClient();
  const shouldDisconnect = !prismaClient;

  try {
    console.log('🌍 Loading Kerala & Pan-India Major Flags datasets...');
    const items = loadAllDatasets();
    const districtCounts = validateItems(items);
    console.log(`✅ Validated ${items.length} major flags across ${districtCounts.size} districts.`);

    // Upsert official curator account so existing user accounts are untouched
    const curatorId = 'u_teritory_wonders';
    await prisma.user.upsert({
      where: { id: curatorId },
      update: {
        displayName: 'Teritory Wonders',
        handle: 'teritory_wonders',
        isVerified: true,
        isActive: true,
        flagStyle: CURATOR_STYLE,
      },
      create: {
        id: curatorId,
        displayName: 'Teritory Wonders',
        handle: 'teritory_wonders',
        email: 'wonders@teritory.app',
        avatarUrl: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=200',
        bio: 'Official Teritory Atlas of India’s Major Wonders & Iconic Destinations.',
        country: 'India',
        countryCode: 'IN',
        state: 'Kerala',
        district: 'Thiruvananthapuram',
        lastLatitude: 8.5241,
        lastLongitude: 76.9366,
        isVerified: true,
        isActive: true,
        flagStyle: CURATOR_STYLE,
      },
    });

    // Insert all major flags in batches of 300 (single SQL statement per batch)
    const BATCH_SIZE = 300;
    let processed = 0;

    for (let i = 0; i < items.length; i += BATCH_SIZE) {
      const batch = items.slice(i, i + BATCH_SIZE);
      const rows = batch.map((item, offset) => {
        const idx = i + offset;
        return {
          id: item.id,
          userId: curatorId,
          placeName: item.placeName.trim(),
          city: item.city.trim(),
          country: 'India',
          countryCode: 'IN',
          continent: 'Asia',
          latitude: item.latitude,
          longitude: item.longitude,
          isMajorFlag: true,
          isHidden: false,
          category: item.category,
          notes: item.notes.trim(),
          photoUrl: resolvePhotoUrl(item, idx),
          kudos: item.kudos || 200,
          flagStyle: styleForCategory(item.category),
        };
      });
      await prisma.flag.createMany({
        data: rows,
        skipDuplicates: true,
      });
      processed += batch.length;
      console.log(`🚩 Seeded ${processed}/${items.length} major flags...`);
    }

    // Sync curator aggregated stats
    const [totalFlags, majorFlags] = await Promise.all([
      prisma.flag.count({ where: { userId: curatorId } }),
      prisma.flag.count({ where: { userId: curatorId, isMajorFlag: true } }),
    ]);

    await prisma.user.update({
      where: { id: curatorId },
      data: { totalFlags, majorFlags },
    });

    console.log('\n📊 District Summary:');
    for (const [key, count] of [...districtCounts.entries()].sort()) {
      console.log(`   - ${key}: ${count} major flags`);
    }
    console.log(`\n🎉 Successfully seeded ${items.length} major flags across ${districtCounts.size} districts!`);
  } finally {
    if (shouldDisconnect) {
      await prisma.$disconnect();
    }
  }
}

if (require.main === module) {
  seedMajorFlags().catch((err) => {
    console.error('❌ Error seeding major flags:', err);
    process.exit(1);
  });
}

module.exports = { seedMajorFlags };

