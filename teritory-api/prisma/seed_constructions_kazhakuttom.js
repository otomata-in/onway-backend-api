const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const daysOffset = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

const PROVIDERS = [
  {
    id: 'cprov_kzk_01',
    userId: 'u_tvm_01',
    companyName: 'Travancore BuildTech Contractors',
    type: 'BUILDING_CONTRACTOR',
    services: ['Turnkey Homes', 'Villa Construction', 'Structural RCC', 'Renovation'],
    description:
      'Turnkey residential & IT-corridor villa construction specialists with in-house civil engineers in Kazhakkoottam.',
    locality: 'Kazhakkoottam',
    gallery: [
      'https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=800',
      'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800',
    ],
    rating: 4.9,
    projectsCompleted: 34,
    isVerified: true,
    lat: 8.5695,
    lng: 76.8746,
  },
  {
    id: 'cprov_kzk_02',
    userId: 'u_tvm_02',
    companyName: 'NH-66 Earthmovers & JCB Fleet',
    type: 'JCB_EXCAVATOR',
    services: ['JCB 3DX', 'Mini Excavator', 'Site Clearing', 'Foundation Trenching'],
    description:
      '24x7 JCB, Hitachi excavator, and breaker rentals with experienced operators across Kazhakkoottam & Technopark.',
    locality: 'Technopark',
    gallery: [
      'https://images.unsplash.com/photo-1581094288338-2314dddb7ece?w=800',
    ],
    rating: 4.8,
    projectsCompleted: 112,
    isVerified: true,
    lat: 8.5589,
    lng: 76.8805,
  },
  {
    id: 'cprov_kzk_03',
    userId: 'u_tvm_03',
    companyName: 'Kulathoor Aggregates & M-Sand',
    type: 'SOIL_SAND_GRAVEL',
    services: ['Washed M-Sand', 'P-Sand', '20mm Metal', 'Red Filling Earth'],
    description:
      'Direct quarry supply of washed M-Sand, plastering P-Sand, and 20mm/12mm blue metal with tipper delivery.',
    locality: 'Kulathoor',
    gallery: [
      'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800',
    ],
    rating: 4.7,
    projectsCompleted: 185,
    isVerified: true,
    lat: 8.5541,
    lng: 76.8762,
  },
  {
    id: 'cprov_kzk_04',
    userId: 'u_tvm_04',
    companyName: 'Karyavattom Ready-Mix & Concrete',
    type: 'CONCRETE',
    services: ['RMC M20/M25/M30', 'Boom Pump', 'Roof Slab Casting', 'Piling'],
    description:
      'Automated batching plant supplying quality-tested Ready-Mix Concrete and boom-pump slab pours.',
    locality: 'Karyavattom',
    gallery: [
      'https://images.unsplash.com/photo-1590486803833-1c5dc8ddd4c8?w=800',
    ],
    rating: 4.8,
    projectsCompleted: 78,
    isVerified: true,
    lat: 8.5734,
    lng: 76.8851,
  },
  {
    id: 'cprov_kzk_05',
    userId: 'u_tvm_05',
    companyName: 'Menamkulam Laterite & Hollow Blocks',
    type: 'BRICK_BLOCK',
    services: ['Laterite Stone', '6-inch Hollow Block', '4-inch Solid Block', 'Interlock Tiles'],
    description:
      'High-compressive-strength machine-cut laterite stones, concrete blocks, and designer interlock pavers.',
    locality: 'Menamkulam',
    gallery: [
      'https://images.unsplash.com/photo-1513467535987-fd81bc7d62f8?w=800',
    ],
    rating: 4.6,
    projectsCompleted: 94,
    isVerified: true,
    lat: 8.5621,
    lng: 76.8548,
  },
  {
    id: 'cprov_kzk_06',
    userId: 'u_tvm_06',
    companyName: 'Sreekaryam Steel & Cement Depot',
    type: 'CEMENT_MATERIALS',
    services: ['TMT Fe-550D', 'OPC/PPC Cement', 'Binding Wire', 'Waterproofing'],
    description:
      'Authorized dealer for JSW/Tata Tiscon TMT bars and Ramco/Ultratech cement with same-day site unload.',
    locality: 'Sreekaryam',
    gallery: [
      'https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?w=800',
    ],
    rating: 4.9,
    projectsCompleted: 210,
    isVerified: true,
    lat: 8.5488,
    lng: 76.9114,
  },
  {
    id: 'cprov_kzk_07',
    userId: 'u_tvm_07',
    companyName: 'Attipra Tipper & Crane Logistics',
    type: 'TIPPER_LORRY',
    services: ['10-Wheeler Tipper', '6-Wheeler Tipper', '25T Hydra Crane', 'Debris Removal'],
    description:
      'Heavy tipper haulage, earth disposal, and hydraulic crane lifting for commercial & residential sites.',
    locality: 'Attipra',
    gallery: [],
    rating: 4.7,
    projectsCompleted: 67,
    isVerified: true,
    lat: 8.5471,
    lng: 76.8722,
  },
  {
    id: 'cprov_kzk_08',
    userId: 'u_tvm_08',
    companyName: 'Kazhakkoottam Truss & Fab Works',
    type: 'ROOFING',
    services: ['GI Truss Roofing', 'Stone-Coated Sheets', 'SS Balcony Railings', 'Motorized Gates'],
    description:
      'Custom weatherproof terrace truss roofing, pergola fabrication, and automated sliding gates.',
    locality: 'Kazhakkoottam',
    gallery: [],
    rating: 4.6,
    projectsCompleted: 53,
    isVerified: false,
    lat: 8.5711,
    lng: 76.8708,
  },
  {
    id: 'cprov_kzk_09',
    userId: 'u_tvm_09',
    companyName: 'Akkulam Granite & Tile Studio',
    type: 'TILE_GRANITE',
    services: ['Italian Marble', 'Vitrified Tiles', 'Granite Staircase', 'Epoxy Grouting'],
    description:
      'Precision tile laying, granite kitchen counter fabrication, and staircase cladding.',
    locality: 'Akkulam',
    gallery: [],
    rating: 4.8,
    projectsCompleted: 46,
    isVerified: true,
    lat: 8.5291,
    lng: 76.8988,
  },
  {
    id: 'cprov_kzk_10',
    userId: 'u_tvm_10',
    companyName: 'Horizon Digital Land Surveyors',
    type: 'SURVEYOR_ARCHITECT',
    services: ['Total Station Survey', 'Plot Demarcation', '3D Elevation', 'Corporation Permit'],
    description:
      'Licensed civil engineers & surveyors for plot boundary demarcation, KMBR plan approval, and 3D views.',
    locality: 'Kazhakkoottam',
    gallery: [],
    rating: 4.9,
    projectsCompleted: 89,
    isVerified: true,
    lat: 8.5678,
    lng: 76.8736,
  },
];

const EQUIPMENT = [
  {
    id: 'eq_kzk_01',
    providerId: 'cprov_kzk_02',
    name: 'JCB 3DX Backhoe Loader (with Operator)',
    category: 'Earthmoving',
    rateType: 'HOURLY',
    rate: 1250,
    description: 'Ideal for foundation excavation, septic pit digging, and plot levelling. Diesel included.',
    isAvailable: true,
  },
  {
    id: 'eq_kzk_02',
    providerId: 'cprov_kzk_02',
    name: 'Hitachi EX70 Mini Excavator',
    category: 'Earthmoving',
    rateType: 'HOURLY',
    rate: 1550,
    description: 'Compact tracked excavator for tight residential lanes and deep trenching.',
    isAvailable: true,
  },
  {
    id: 'eq_kzk_03',
    providerId: 'cprov_kzk_07',
    name: '10-Wheeler Hydraulic Tipper Lorry',
    category: 'Haulage',
    rateType: 'TRIP',
    rate: 2800,
    description: 'Bulk sand, gravel, or excavated earth transport within 15 km of Kazhakkoottam.',
    isAvailable: true,
  },
  {
    id: 'eq_kzk_04',
    providerId: 'cprov_kzk_07',
    name: '25-Ton Hydra Mobile Crane',
    category: 'Lifting',
    rateType: 'HOURLY',
    rate: 2200,
    description: 'Steel truss erection, precast slab lifting, and transformer placement.',
    isAvailable: true,
  },
  {
    id: 'eq_kzk_05',
    providerId: 'cprov_kzk_04',
    name: 'Concrete Boom Pump (36m Reach)',
    category: 'Concrete',
    rateType: 'DAILY',
    rate: 14500,
    description: 'High-volume slab concreting pump for multi-storey residential & commercial pours.',
    isAvailable: true,
  },
  {
    id: 'eq_kzk_06',
    providerId: 'cprov_kzk_01',
    name: 'Cuplock Scaffolding Set (1000 sq.ft)',
    category: 'Scaffolding',
    rateType: 'DAILY',
    rate: 1800,
    description: 'Heavy-duty MS cuplock props, ledgers, and steel centering plates.',
    isAvailable: true,
  },
  {
    id: 'eq_kzk_07',
    providerId: 'cprov_kzk_01',
    name: 'Needle Concrete Vibrator & Bar Cutter',
    category: 'Tools',
    rateType: 'DAILY',
    rate: 850,
    description: 'Portable petrol/electric concrete vibrator with 40mm needle.',
    isAvailable: true,
  },
  {
    id: 'eq_kzk_08',
    providerId: 'cprov_kzk_10',
    name: 'Leica Total Station Survey Kit + Crew',
    category: 'Surveying',
    rateType: 'DAILY',
    rate: 4500,
    description: 'High-precision boundary demarcation and contour mapping with CAD drawing.',
    isAvailable: false,
  },
];

const MATERIALS = [
  {
    id: 'mat_kzk_01',
    providerId: 'cprov_kzk_03',
    name: 'Double-Washed M-Sand (Concreting Grade)',
    category: 'Sand & Aggregates',
    unitPrice: 5400,
    unit: 'unit (100 cft)',
    minOrder: '1 load (150 cft)',
    deliveryAvailable: true,
  },
  {
    id: 'mat_kzk_02',
    providerId: 'cprov_kzk_03',
    name: 'Fine P-Sand (Plastering Grade)',
    category: 'Sand & Aggregates',
    unitPrice: 5800,
    unit: 'unit (100 cft)',
    minOrder: '1 load',
    deliveryAvailable: true,
  },
  {
    id: 'mat_kzk_03',
    providerId: 'cprov_kzk_03',
    name: '20mm Crushed Blue Metal Aggregate',
    category: 'Sand & Aggregates',
    unitPrice: 4300,
    unit: 'unit (100 cft)',
    minOrder: '1 load',
    deliveryAvailable: true,
  },
  {
    id: 'mat_kzk_04',
    providerId: 'cprov_kzk_05',
    name: 'Machine-Cut Laterite Stone (Vettu Kallu)',
    category: 'Bricks & Blocks',
    unitPrice: 44,
    unit: 'piece',
    minOrder: '500 pieces',
    deliveryAvailable: true,
  },
  {
    id: 'mat_kzk_05',
    providerId: 'cprov_kzk_05',
    name: '6-Inch Heavy-Duty Hollow Concrete Blocks',
    category: 'Bricks & Blocks',
    unitPrice: 52,
    unit: 'piece',
    minOrder: '300 pieces',
    deliveryAvailable: true,
  },
  {
    id: 'mat_kzk_06',
    providerId: 'cprov_kzk_06',
    name: 'Ultratech / Ramco OPC 53 Grade Cement',
    category: 'Cement',
    unitPrice: 415,
    unit: 'bag (50 kg)',
    minOrder: '25 bags',
    deliveryAvailable: true,
  },
  {
    id: 'mat_kzk_07',
    providerId: 'cprov_kzk_06',
    name: 'Tata Tiscon Fe-550D TMT Steel Bars',
    category: 'Steel',
    unitPrice: 72500,
    unit: 'tonne',
    minOrder: '0.5 tonne',
    deliveryAvailable: true,
  },
  {
    id: 'mat_kzk_08',
    providerId: 'cprov_kzk_04',
    name: 'M25 Grade Ready-Mix Concrete (RMC)',
    category: 'Concrete',
    unitPrice: 5650,
    unit: 'cum',
    minOrder: '6 cum (1 transit mixer)',
    deliveryAvailable: true,
  },
  {
    id: 'mat_kzk_09',
    providerId: 'cprov_kzk_09',
    name: '80mm Heavy Interlock Driveway Pavers',
    category: 'Tiles & Pavers',
    unitPrice: 68,
    unit: 'sqft',
    minOrder: '250 sqft',
    deliveryAvailable: true,
  },
];

const POSTS = [
  {
    id: 'cpost_kzk_01',
    posterId: 'u_akhil',
    category: 'EARTHWORK',
    subType: 'Plot Levelling & Foundation Trench',
    description:
      'Need a JCB 3DX for 1 day to level a 12-cent plot near Technopark Phase III and excavate footing pits.',
    locality: 'Kazhakkoottam',
    lat: 8.5642,
    lng: 76.8794,
    budgetMin: 9000,
    budgetMax: 13000,
    timeline: 'This week',
    photos: [
      'https://images.unsplash.com/photo-1581094288338-2314dddb7ece?w=800',
    ],
    status: 'OPEN',
  },
  {
    id: 'cpost_kzk_02',
    posterId: 'u_akhil',
    category: 'ROOFING',
    subType: 'Terrace Pergola & GI Truss Canopy',
    description:
      'Looking for quotes on a 650 sq.ft stone-coated roofing canopy on the 2nd floor terrace in Karyavattom.',
    locality: 'Karyavattom',
    lat: 8.5731,
    lng: 76.8855,
    budgetMin: 120000,
    budgetMax: 165000,
    timeline: 'Within 2 weeks',
    photos: [],
    status: 'QUOTED',
  },
  {
    id: 'cpost_kzk_03',
    posterId: 'u_akhil',
    category: 'SURVEYOR_ARCHITECT',
    subType: 'Boundary Demarcation & KMBR Plan',
    description:
      'Completed digital Total Station survey and boundary stone marking for Kazhakkoottam plot.',
    locality: 'Kazhakkoottam',
    lat: 8.5689,
    lng: 76.8734,
    budgetMin: 6000,
    budgetMax: 8500,
    timeline: 'Completed',
    photos: [],
    status: 'COMPLETED',
  },
  {
    id: 'cpost_kzk_04',
    posterId: 'u1',
    category: 'CONCRETE',
    subType: 'First Floor Roof Slab RMC (28 cum)',
    description:
      'Require M25 Ready-Mix Concrete with boom pump for 2100 sq.ft roof slab near Kulathoor.',
    locality: 'Kulathoor',
    lat: 8.5535,
    lng: 76.8765,
    budgetMin: 160000,
    budgetMax: 185000,
    timeline: 'Next Monday',
    photos: [],
    status: 'OPEN',
  },
  {
    id: 'cpost_kzk_05',
    posterId: 'u2',
    category: 'BUILDING_CONTRACTOR',
    subType: 'G+1 Residential Villa Turnkey Build',
    description:
      'Planning a 2200 sq.ft 3 BHK contemporary house on 7 cents in Menamkulam. Seeking itemized per-sqft quotes.',
    locality: 'Menamkulam',
    lat: 8.5618,
    lng: 76.8542,
    budgetMin: 4200000,
    budgetMax: 4800000,
    timeline: 'Next month',
    photos: [],
    status: 'OPEN',
  },
  {
    id: 'cpost_kzk_06',
    posterId: 'u_tvm_03',
    category: 'TILE_GRANITE',
    subType: '1800 sq.ft Vitrified Floor & Staircase Granite',
    description:
      'Need experienced tiling crew for double-charge vitrified flooring + black galaxy granite steps in Sreekaryam.',
    locality: 'Sreekaryam',
    lat: 8.5482,
    lng: 76.9125,
    budgetMin: 85000,
    budgetMax: 110000,
    timeline: 'This week',
    photos: [],
    status: 'OPEN',
  },
];

const QUOTES = [
  {
    id: 'cquote_kzk_01',
    postId: 'cpost_kzk_01',
    providerId: 'cprov_kzk_02',
    amount: 10500,
    notes: 'JCB 3DX full 8-hour shift including diesel and operator. Available tomorrow 8 AM.',
    status: 'PENDING',
  },
  {
    id: 'cquote_kzk_02',
    postId: 'cpost_kzk_01',
    providerId: 'cprov_kzk_07',
    amount: 11800,
    notes: 'Can bring JCB + 1 tipper for excess earth shifting.',
    status: 'PENDING',
  },
  {
    id: 'cquote_kzk_03',
    postId: 'cpost_kzk_02',
    providerId: 'cprov_kzk_08',
    amount: 142000,
    notes: 'Apollo GI square tube truss + stone-coated charcoal tiles with 10-yr leak warranty.',
    status: 'PENDING',
  },
  {
    id: 'cquote_kzk_04',
    postId: 'cpost_kzk_03',
    providerId: 'cprov_kzk_10',
    amount: 7200,
    notes: 'Total Station survey + AutoCAD boundary sketch delivered.',
    status: 'ACCEPTED',
  },
  {
    id: 'cquote_kzk_05',
    postId: 'cpost_kzk_04',
    providerId: 'cprov_kzk_04',
    amount: 168000,
    notes: '28 cum M25 RMC + 36m boom pump + cube test report included.',
    status: 'PENDING',
  },
];

const PROJECTS = [
  {
    id: 'proj_kzk_01',
    userId: 'u_akhil',
    name: 'Karyavattom 4 BHK Villa Build',
    description: '2650 sq.ft contemporary G+1 home near Greenfield Stadium, Karyavattom.',
    locality: 'Karyavattom',
    lat: 8.5731,
    lng: 76.8855,
    status: 'ACTIVE',
    milestones: [
      {
        id: 'pm_kzk_01',
        title: 'Total Station Survey & Soil Test',
        status: 'COMPLETED',
        date: daysOffset(-45),
        notes: 'Hard laterite strata found at 1.4m depth.',
        photos: [],
        orderIndex: 0,
      },
      {
        id: 'pm_kzk_02',
        title: 'Excavation & Footing Concrete',
        status: 'COMPLETED',
        date: daysOffset(-28),
        notes: 'M25 RMC poured for 18 column footings.',
        photos: [],
        orderIndex: 1,
      },
      {
        id: 'pm_kzk_03',
        title: 'Plinth Beam & Basement Filling',
        status: 'COMPLETED',
        date: daysOffset(-14),
        notes: 'Anti-termite treatment & compaction finished.',
        photos: [],
        orderIndex: 2,
      },
      {
        id: 'pm_kzk_04',
        title: 'Ground Floor Masonry & Lintel',
        status: 'IN_PROGRESS',
        date: daysOffset(5),
        notes: 'Laterite block work 75% complete.',
        photos: [],
        orderIndex: 3,
      },
      {
        id: 'pm_kzk_05',
        title: 'First Floor Slab & Roof Concreting',
        status: 'PENDING',
        date: daysOffset(22),
        notes: 'Scheduled with Karyavattom Ready-Mix.',
        photos: [],
        orderIndex: 4,
      },
    ],
    expenses: [
      {
        id: 'pe_kzk_01',
        description: 'Total Station Survey & KMBR Plan Fee',
        amount: 42000,
        category: 'Permits',
        date: daysOffset(-44),
      },
      {
        id: 'pe_kzk_02',
        description: 'JCB Excavation & Foundation Pits (2 days)',
        amount: 21000,
        category: 'Equipment',
        date: daysOffset(-30),
      },
      {
        id: 'pe_kzk_03',
        description: 'Tata Tiscon TMT Steel (4.5 Tonnes)',
        amount: 326250,
        category: 'Materials',
        date: daysOffset(-26),
      },
      {
        id: 'pe_kzk_04',
        description: 'M25 RMC Footing & Plinth Pour',
        amount: 148000,
        category: 'Materials',
        date: daysOffset(-18),
      },
      {
        id: 'pe_kzk_05',
        description: 'Masonry & Bar Bending Labour Advance',
        amount: 115000,
        category: 'Labor',
        date: daysOffset(-7),
      },
    ],
  },
  {
    id: 'proj_kzk_02',
    userId: 'u_akhil',
    name: 'Technopark Phase III Plot Compound Wall',
    description: '12-cent plot boundary wall, gate pillar & borewell setup.',
    locality: 'Kazhakkoottam',
    lat: 8.5642,
    lng: 76.8794,
    status: 'PLANNING',
    milestones: [
      {
        id: 'pm_kzk_06',
        title: 'Boundary Line Peg Marking',
        status: 'COMPLETED',
        date: daysOffset(-5),
        notes: 'Demarcated all 4 corners.',
        photos: [],
        orderIndex: 0,
      },
      {
        id: 'pm_kzk_07',
        title: 'RR Masonry Foundation & Belt',
        status: 'PENDING',
        date: daysOffset(7),
        notes: 'Awaiting laterite stone delivery.',
        photos: [],
        orderIndex: 1,
      },
    ],
    expenses: [
      {
        id: 'pe_kzk_06',
        description: 'Boundary Survey & Corner Stones',
        amount: 7200,
        category: 'Permits',
        date: daysOffset(-5),
      },
    ],
  },
  {
    id: 'proj_kzk_03',
    userId: 'u_akhil',
    name: 'Kazhakkoottam Showroom Interior Fitout',
    description: 'Completed glass facade, false ceiling & 3-phase lighting setup.',
    locality: 'Kazhakkoottam',
    lat: 8.5689,
    lng: 76.8734,
    status: 'COMPLETED',
    milestones: [
      {
        id: 'pm_kzk_08',
        title: 'Toughened Glass & ACP Facade',
        status: 'COMPLETED',
        date: daysOffset(-60),
        notes: '12mm Saint-Gobain toughened glass installed.',
        photos: [],
        orderIndex: 0,
      },
      {
        id: 'pm_kzk_09',
        title: 'Gypsum Ceiling & Track Lighting',
        status: 'COMPLETED',
        date: daysOffset(-40),
        notes: 'Final handover complete.',
        photos: [],
        orderIndex: 1,
      },
    ],
    expenses: [
      {
        id: 'pe_kzk_07',
        description: 'Toughened Glass & Aluminium Partition',
        amount: 185000,
        category: 'Finishing',
        date: daysOffset(-55),
      },
      {
        id: 'pe_kzk_08',
        description: 'Commercial Electrical & Track Lights',
        amount: 64000,
        category: 'Materials',
        date: daysOffset(-42),
      },
    ],
  },
];

async function main() {
  console.log('🏗️ Seeding Kazhakkoottam (Thiruvananthapuram) Constructions data...');
  await prisma.$connect();

  for (const prov of PROVIDERS) {
    await prisma.constructionProvider.upsert({
      where: { userId: prov.userId },
      update: prov,
      create: prov,
    });
  }
  console.log(`✅ Upserted ${PROVIDERS.length} ConstructionProvider records.`);

  for (const eq of EQUIPMENT) {
    await prisma.equipmentListing.upsert({
      where: { id: eq.id },
      update: eq,
      create: eq,
    });
  }
  console.log(`✅ Upserted ${EQUIPMENT.length} EquipmentListing records.`);

  for (const mat of MATERIALS) {
    await prisma.materialListing.upsert({
      where: { id: mat.id },
      update: mat,
      create: mat,
    });
  }
  console.log(`✅ Upserted ${MATERIALS.length} MaterialListing records.`);

  for (const post of POSTS) {
    await prisma.constructionPost.upsert({
      where: { id: post.id },
      update: post,
      create: post,
    });
  }
  console.log(`✅ Upserted ${POSTS.length} ConstructionPost records.`);

  for (const q of QUOTES) {
    await prisma.constructionQuote.upsert({
      where: { postId_providerId: { postId: q.postId, providerId: q.providerId } },
      update: { amount: q.amount, notes: q.notes, status: q.status },
      create: q,
    });
  }
  console.log(`✅ Upserted ${QUOTES.length} ConstructionQuote records.`);

  for (const proj of PROJECTS) {
    const { milestones, expenses, ...projData } = proj;
    await prisma.project.upsert({
      where: { id: proj.id },
      update: projData,
      create: projData,
    });
    for (const m of milestones) {
      await prisma.projectMilestone.upsert({
        where: { id: m.id },
        update: { ...m, projectId: proj.id },
        create: { ...m, projectId: proj.id },
      });
    }
    for (const e of expenses) {
      await prisma.projectExpense.upsert({
        where: { id: e.id },
        update: { ...e, projectId: proj.id },
        create: { ...e, projectId: proj.id },
      });
    }
  }
  console.log(`✅ Upserted ${PROJECTS.length} Projects with milestones & expenses.`);
}

main()
  .catch((err) => {
    console.error('❌ Constructions seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

