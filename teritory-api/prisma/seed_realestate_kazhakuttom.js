const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

/**
 * Helper to create a small rectangular plot polygon around (lat, lng).
 */
function makeBoundary(lat, lng, dLat = 0.00025, dLng = 0.0003) {
  return [
    [Number((lat + dLat).toFixed(6)), Number((lng - dLng).toFixed(6))],
    [Number((lat + dLat).toFixed(6)), Number((lng + dLng).toFixed(6))],
    [Number((lat - dLat).toFixed(6)), Number((lng + dLng).toFixed(6))],
    [Number((lat - dLat).toFixed(6)), Number((lng - dLng).toFixed(6))],
  ];
}

const PROPERTIES = [
  // ── Akhil's own listings (for My Properties: ACTIVE + SOLD) ──
  {
    id: 'prop_kzk_01',
    userId: 'u_akhil',
    type: 'LAND',
    title: '12 Cent Residential Plot near Technopark Phase III',
    description:
      'Level rectangular residential plot 600m from Technopark Phase III gate. Tarred 5m panchayat road frontage, corporation water & KSEB 3-phase line.',
    price: 8400000, // ₹84 Lakhs (₹7L/cent)
    area: 12,
    areaUnit: 'cents',
    facing: 'East',
    roadAccess: true,
    water: true,
    electricity: true,
    negotiable: true,
    locality: 'Kazhakkoottam',
    district: 'Thiruvananthapuram',
    lat: 8.5642,
    lng: 76.8794,
    boundary: makeBoundary(8.5642, 76.8794, 0.00022, 0.00028),
    photos: [
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800',
      'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?w=800',
    ],
    contactPreference: 'PHONE',
    viewsCount: 142,
    status: 'ACTIVE',
  },
  {
    id: 'prop_kzk_02',
    userId: 'u_akhil',
    type: 'VILLA',
    title: '4 BHK Contemporary Villa in Karyavattom',
    description:
      '2650 sq.ft gated villa 1.1 km from Greenfield International Stadium. Modular kitchen, solar water heater, covered 2-car porch, landscaped lawn.',
    price: 16500000, // ₹1.65 Cr
    area: 2650,
    areaUnit: 'sqft',
    facing: 'North',
    roadAccess: true,
    water: true,
    electricity: true,
    negotiable: true,
    locality: 'Karyavattom',
    district: 'Thiruvananthapuram',
    lat: 8.5731,
    lng: 76.8855,
    boundary: makeBoundary(8.5731, 76.8855, 0.00018, 0.00022),
    photos: [
      'https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=800',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800',
    ],
    contactPreference: 'CHAT',
    viewsCount: 98,
    status: 'ACTIVE',
  },
  {
    id: 'prop_kzk_03',
    userId: 'u_akhil',
    type: 'COMMERCIAL',
    title: 'Ground Floor Showroom Space at Kazhakkoottam Jn',
    description:
      'Prime NH-66 frontage retail/office space 200m from Kazhakkoottam Bypass junction. Dedicated basement parking and glass facade.',
    price: 22500000, // ₹2.25 Cr
    area: 1850,
    areaUnit: 'sqft',
    facing: 'West',
    roadAccess: true,
    water: true,
    electricity: true,
    negotiable: false,
    locality: 'Kazhakkoottam',
    district: 'Thiruvananthapuram',
    lat: 8.5689,
    lng: 76.8734,
    boundary: makeBoundary(8.5689, 76.8734, 0.00015, 0.00020),
    photos: [
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800',
    ],
    contactPreference: 'PHONE',
    viewsCount: 215,
    status: 'SOLD',
  },

  // ── Nearby Kazhakkoottam / Technopark / Kulathoor / Menamkulam / Sreekaryam ──
  {
    id: 'prop_kzk_04',
    userId: 'u_tvm_01',
    type: 'APARTMENT',
    title: '3 BHK Tech-Park View Apartment, Kulathoor',
    description:
      '1580 sq.ft 9th-floor corner apartment overlooking Technopark Phase I. Clubhouse, pool, EV charging bay, 24x7 security.',
    price: 9200000, // ₹92 Lakhs
    area: 1580,
    areaUnit: 'sqft',
    facing: 'East',
    roadAccess: true,
    water: true,
    electricity: true,
    negotiable: true,
    locality: 'Kulathoor',
    district: 'Thiruvananthapuram',
    lat: 8.5535,
    lng: 76.8765,
    boundary: makeBoundary(8.5535, 76.8765),
    photos: [
      'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800',
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800',
    ],
    contactPreference: 'PHONE',
    viewsCount: 184,
    status: 'ACTIVE',
  },
  {
    id: 'prop_kzk_05',
    userId: 'u_tvm_01',
    type: 'LAND',
    title: '8.5 Cent Corner Plot near Greenfield Stadium',
    description:
      'Elevated dry land with compound wall on two sides. 400m from NH-66 Karyavattom campus gate. Ideal for duplex home.',
    price: 6800000, // ₹68 Lakhs
    area: 8.5,
    areaUnit: 'cents',
    facing: 'North-East',
    roadAccess: true,
    water: true,
    electricity: true,
    negotiable: true,
    locality: 'Karyavattom',
    district: 'Thiruvananthapuram',
    lat: 8.5712,
    lng: 76.8818,
    boundary: makeBoundary(8.5712, 76.8818, 0.00020, 0.00024),
    photos: [
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800',
    ],
    contactPreference: 'PHONE',
    viewsCount: 112,
    status: 'ACTIVE',
  },
  {
    id: 'prop_kzk_06',
    userId: 'u_tvm_03',
    type: 'HOUSE',
    title: '3 BHK Independent House at Menamkulam',
    description:
      'Newly built 1720 sq.ft two-storey house on 6 cents near Menamkulam coastal road. Open well + borewell, inverter wiring.',
    price: 7800000, // ₹78 Lakhs
    area: 1720,
    areaUnit: 'sqft',
    facing: 'South',
    roadAccess: true,
    water: true,
    electricity: true,
    negotiable: true,
    locality: 'Menamkulam',
    district: 'Thiruvananthapuram',
    lat: 8.5618,
    lng: 76.8542,
    boundary: makeBoundary(8.5618, 76.8542),
    photos: [
      'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=800',
      'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=800',
    ],
    contactPreference: 'CHAT',
    viewsCount: 87,
    status: 'ACTIVE',
  },
  {
    id: 'prop_kzk_07',
    userId: 'u_tvm_03',
    type: 'VILLA',
    title: 'Luxury Waterfront Villa near Akkulam Lake',
    description:
      '3400 sq.ft designer 4 BHK villa overlooking Akkulam backwaters. Private deck, home theatre room, teakwood interiors.',
    price: 26000000, // ₹2.60 Cr
    area: 3400,
    areaUnit: 'sqft',
    facing: 'West',
    roadAccess: true,
    water: true,
    electricity: true,
    negotiable: false,
    locality: 'Akkulam',
    district: 'Thiruvananthapuram',
    lat: 8.5284,
    lng: 76.8992,
    boundary: makeBoundary(8.5284, 76.8992, 0.00028, 0.00032),
    photos: [
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800',
    ],
    contactPreference: 'PHONE',
    viewsCount: 263,
    status: 'ACTIVE',
  },
  {
    id: 'prop_kzk_08',
    userId: 'u_tvm_06',
    type: 'COMMERCIAL',
    title: 'IT Co-Working & Office Floor, Technopark Road',
    description:
      '4200 sq.ft warm-shell commercial floor 300m from Technopark Main Gate. Lift, DG backup, 12 dedicated car parks.',
    price: 38000000, // ₹3.80 Cr
    area: 4200,
    areaUnit: 'sqft',
    facing: 'East',
    roadAccess: true,
    water: true,
    electricity: true,
    negotiable: true,
    locality: 'Technopark',
    district: 'Thiruvananthapuram',
    lat: 8.5579,
    lng: 76.8804,
    boundary: makeBoundary(8.5579, 76.8804, 0.00020, 0.00025),
    photos: [
      'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800',
    ],
    contactPreference: 'PHONE',
    viewsCount: 159,
    status: 'ACTIVE',
  },
  {
    id: 'prop_kzk_09',
    userId: 'u_tvm_06',
    type: 'FARM',
    title: '1.2 Acre Coconut & Mango Homestead, Pallipuram',
    description:
      'Fertile 1.2 acre green farm plot 4 km north of Kazhakkoottam near CRPF camp. 45 yielding coconut palms, perennial well.',
    price: 14400000, // ₹1.44 Cr
    area: 1.2,
    areaUnit: 'acres',
    facing: 'East',
    roadAccess: true,
    water: true,
    electricity: false,
    negotiable: true,
    locality: 'Pallipuram',
    district: 'Thiruvananthapuram',
    lat: 8.6015,
    lng: 76.8548,
    boundary: makeBoundary(8.6015, 76.8548, 0.00045, 0.00050),
    photos: [
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800',
    ],
    contactPreference: 'PHONE',
    viewsCount: 64,
    status: 'ACTIVE',
  },
  {
    id: 'prop_kzk_10',
    userId: 'u_tvm_08',
    type: 'APARTMENT',
    title: '2 BHK Smart Studio Flat near Infosys Campus',
    description:
      '1080 sq.ft semi-furnished 2 BHK ideal for IT professionals & rental yield (₹24k/mo). Walking distance to Attipra.',
    price: 5600000, // ₹56 Lakhs
    area: 1080,
    areaUnit: 'sqft',
    facing: 'North',
    roadAccess: true,
    water: true,
    electricity: true,
    negotiable: true,
    locality: 'Attipra',
    district: 'Thiruvananthapuram',
    lat: 8.5468,
    lng: 76.8719,
    boundary: makeBoundary(8.5468, 76.8719),
    photos: [
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800',
    ],
    contactPreference: 'CHAT',
    viewsCount: 193,
    status: 'ACTIVE',
  },
  {
    id: 'prop_kzk_11',
    userId: 'u_tvm_08',
    type: 'HOUSE',
    title: '4 BHK Traditional Courtyard Home, Sreekaryam',
    description:
      '2300 sq.ft nadumuttam-inspired home on 10 cents near CET Engineering College, Sreekaryam. Quiet residential lane.',
    price: 12800000, // ₹1.28 Cr
    area: 2300,
    areaUnit: 'sqft',
    facing: 'East',
    roadAccess: true,
    water: true,
    electricity: true,
    negotiable: true,
    locality: 'Sreekaryam',
    district: 'Thiruvananthapuram',
    lat: 8.5482,
    lng: 76.9125,
    boundary: makeBoundary(8.5482, 76.9125),
    photos: [
      'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=800',
    ],
    contactPreference: 'PHONE',
    viewsCount: 118,
    status: 'ACTIVE',
  },
  {
    id: 'prop_kzk_12',
    userId: 'u2',
    type: 'LAND',
    title: '5 Cent Budget House Plot, Thumba',
    description:
      'Compact 5 cent plot 700m from Thumba coastal stretch. Good 4m access road, clear title deed, ready for immediate registration.',
    price: 2750000, // ₹27.5 Lakhs
    area: 5,
    areaUnit: 'cents',
    facing: 'West',
    roadAccess: true,
    water: false,
    electricity: true,
    negotiable: true,
    locality: 'Thumba',
    district: 'Thiruvananthapuram',
    lat: 8.5412,
    lng: 76.8634,
    boundary: makeBoundary(8.5412, 76.8634, 0.00016, 0.00018),
    photos: [
      'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?w=800',
    ],
    contactPreference: 'PHONE',
    viewsCount: 73,
    status: 'ACTIVE',
  },
  {
    id: 'prop_kzk_13',
    userId: 'u1',
    type: 'COMMERCIAL',
    title: '20 Cent Highway Commercial Plot, Kazhakkoottam Bypass',
    description:
      'High-visibility 20 cent commercial land directly abutting NH-66 service road near Kazhakkoottam flyover. Suitable for hotel or hospital.',
    price: 42000000, // ₹4.20 Cr
    area: 20,
    areaUnit: 'cents',
    facing: 'East',
    roadAccess: true,
    water: true,
    electricity: true,
    negotiable: false,
    locality: 'Kazhakkoottam',
    district: 'Thiruvananthapuram',
    lat: 8.5705,
    lng: 76.8748,
    boundary: makeBoundary(8.5705, 76.8748, 0.00026, 0.00032),
    photos: [
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800',
    ],
    contactPreference: 'PHONE',
    viewsCount: 241,
    status: 'ACTIVE',
  },
  {
    id: 'prop_kzk_14',
    userId: 'u_tvm_02',
    type: 'FARM',
    title: '65 Cent Organic Spice & Rubber Estate, Pothencode',
    description:
      'Peaceful 65 cent hillside estate 6 km from Kazhakkoottam. Pepper vines, nutmeg, and natural stream border.',
    price: 5850000, // ₹58.5 Lakhs
    area: 65,
    areaUnit: 'cents',
    facing: 'South',
    roadAccess: false,
    water: true,
    electricity: false,
    negotiable: true,
    locality: 'Pothencode',
    district: 'Thiruvananthapuram',
    lat: 8.6185,
    lng: 76.8932,
    boundary: makeBoundary(8.6185, 76.8932, 0.00038, 0.00042),
    photos: [
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800',
    ],
    contactPreference: 'CHAT',
    viewsCount: 49,
    status: 'ACTIVE',
  },
  {
    id: 'prop_kzk_15',
    userId: 'u_tvm_04',
    type: 'APARTMENT',
    title: '3 BHK Penthouse with Terrace Garden, Kazhakkoottam',
    description:
      '2150 sq.ft top-floor duplex penthouse near Sainik School Kazhakkoottam. Private landscaped sky-deck & 2 covered parkings.',
    price: 13800000, // ₹1.38 Cr
    area: 2150,
    areaUnit: 'sqft',
    facing: 'North-East',
    roadAccess: true,
    water: true,
    electricity: true,
    negotiable: true,
    locality: 'Kazhakkoottam',
    district: 'Thiruvananthapuram',
    lat: 8.5764,
    lng: 76.8712,
    boundary: makeBoundary(8.5764, 76.8712),
    photos: [
      'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800',
    ],
    contactPreference: 'PHONE',
    viewsCount: 166,
    status: 'ACTIVE',
  },
  {
    id: 'prop_kzk_16',
    userId: 'u_tvm_05',
    type: 'VILLA',
    title: '3 BHK Minimalist Villa, Kulathoor Enclave',
    description:
      '1950 sq.ft gated community villa 900m from UST Global campus. Solar net-metering, rainwater harvesting, children park.',
    price: 11200000, // ₹1.12 Cr
    area: 1950,
    areaUnit: 'sqft',
    facing: 'East',
    roadAccess: true,
    water: true,
    electricity: true,
    negotiable: true,
    locality: 'Kulathoor',
    district: 'Thiruvananthapuram',
    lat: 8.5508,
    lng: 76.8831,
    boundary: makeBoundary(8.5508, 76.8831),
    photos: [
      'https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=800',
    ],
    contactPreference: 'CHAT',
    viewsCount: 129,
    status: 'ACTIVE',
  },
];

const AGENTS = [
  {
    id: 'agent_kzk_01',
    userId: 'u_tvm_01',
    licenseNo: 'K-RERA/AG/00412',
    agency: 'Technopark Horizon Realty',
    locality: 'Kazhakkoottam & Kulathoor',
    bio: 'Specialist in Technopark corridor residential plots, luxury villas, and IT commercial spaces.',
    rating: 4.9,
    isVerified: true,
  },
  {
    id: 'agent_kzk_02',
    userId: 'u_tvm_03',
    licenseNo: 'K-RERA/AG/00589',
    agency: 'Travancore Coastal Estates',
    locality: 'Menamkulam & Akkulam',
    bio: 'Waterfront homes, coastal villas, and clear-title family houses across West Trivandrum.',
    rating: 4.8,
    isVerified: true,
  },
  {
    id: 'agent_kzk_03',
    userId: 'u_tvm_06',
    licenseNo: 'K-RERA/AG/00731',
    agency: 'NH-66 Commercial Advisors',
    locality: 'Kazhakkoottam Bypass',
    bio: 'Commercial floors, highway plots, and farmland investments in Thiruvananthapuram.',
    rating: 4.7,
    isVerified: true,
  },
  {
    id: 'agent_kzk_04',
    userId: 'u_tvm_08',
    licenseNo: null,
    agency: 'Sreekaryam & Attipra Homes',
    locality: 'Sreekaryam & Attipra',
    bio: 'Helping first-time IT buyers find apartments and courtyard homes near CET & Infosys.',
    rating: 4.6,
    isVerified: false,
  },
];

async function main() {
  console.log('🏡 Seeding Kazhakkoottam (Thiruvananthapuram) Real Estate data...');
  await prisma.$connect();

  // Upsert all properties idempotently
  for (const prop of PROPERTIES) {
    await prisma.property.upsert({
      where: { id: prop.id },
      update: prop,
      create: prop,
    });
  }
  console.log(`✅ Upserted ${PROPERTIES.length} Kazhakkoottam properties.`);

  // Upsert agents & sync their active listing counts
  for (const agent of AGENTS) {
    const activeCount = await prisma.property.count({
      where: { userId: agent.userId, status: 'ACTIVE' },
    });
    await prisma.realEstateAgent.upsert({
      where: { userId: agent.userId },
      update: { ...agent, listingsCount: activeCount },
      create: { ...agent, listingsCount: activeCount },
    });
  }
  console.log(`✅ Upserted ${AGENTS.length} Real Estate Agents.`);

  // Saved properties for u_akhil (and u1)
  const savedPairs = [
    { id: 'saved_kzk_01', userId: 'u_akhil', propertyId: 'prop_kzk_04' },
    { id: 'saved_kzk_02', userId: 'u_akhil', propertyId: 'prop_kzk_07' },
    { id: 'saved_kzk_03', userId: 'u_akhil', propertyId: 'prop_kzk_08' },
    { id: 'saved_kzk_04', userId: 'u_akhil', propertyId: 'prop_kzk_13' },
    { id: 'saved_kzk_05', userId: 'u1', propertyId: 'prop_kzk_01' },
    { id: 'saved_kzk_06', userId: 'u1', propertyId: 'prop_kzk_02' },
  ];
  for (const s of savedPairs) {
    await prisma.savedProperty.upsert({
      where: { userId_propertyId: { userId: s.userId, propertyId: s.propertyId } },
      update: {},
      create: s,
    });
  }
  console.log(`✅ Upserted ${savedPairs.length} SavedProperty records.`);

  // Property inquiries (both sent by u_akhil and received on u_akhil's listings)
  const inquiries = [
    {
      id: 'inq_kzk_01',
      fromUserId: 'u_tvm_02',
      propertyId: 'prop_kzk_01',
      type: 'VISIT',
      message: 'Hi Akhil, can I visit the Technopark Phase III plot this Saturday at 10 AM?',
    },
    {
      id: 'inq_kzk_02',
      fromUserId: 'u_tvm_05',
      propertyId: 'prop_kzk_01',
      type: 'CALL',
      message: 'Interested in the 12 cent plot. Is the price negotiable for full down payment?',
    },
    {
      id: 'inq_kzk_03',
      fromUserId: 'u2',
      propertyId: 'prop_kzk_02',
      type: 'CHAT',
      message: 'Hello, does the Karyavattom villa come with modular kitchen appliances included?',
    },
    {
      id: 'inq_kzk_04',
      fromUserId: 'u_akhil',
      propertyId: 'prop_kzk_04',
      type: 'VISIT',
      message: 'Would like to schedule a site visit for the 3 BHK Kulathoor apartment tomorrow.',
    },
    {
      id: 'inq_kzk_05',
      fromUserId: 'u_akhil',
      propertyId: 'prop_kzk_08',
      type: 'CALL',
      message: 'Checking floor plan & lease/sale terms for the Technopark Road commercial floor.',
    },
    {
      id: 'inq_kzk_06',
      fromUserId: 'u_akhil',
      propertyId: 'prop_kzk_13',
      type: 'CHAT',
      message: 'Please share survey sketch and NH-66 frontage width for the 20 cent plot.',
    },
  ];
  for (const inq of inquiries) {
    await prisma.propertyInquiry.upsert({
      where: { id: inq.id },
      update: inq,
      create: inq,
    });
  }
  console.log(`✅ Upserted ${inquiries.length} PropertyInquiry records.`);
}

main()
  .catch((err) => {
    console.error('❌ Real Estate seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

