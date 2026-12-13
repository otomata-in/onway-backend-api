const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function istDateStr(daysOffset = 0) {
  const istNow = new Date(Date.now() + IST_OFFSET_MS + daysOffset * 24 * 60 * 60 * 1000);
  return istNow.toISOString().slice(0, 10);
}

function hoursFromNow(hours) {
  return new Date(Date.now() + hours * 3600 * 1000);
}

function daysFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

// Reuses existing owner accounts in DB so all relations stay valid cleanly.
const EXTRA_USERS = [
  { id: 'u_tvm_17', displayName: 'Dr. Sreekumar Pillai', handle: 'drsreekumar', phone: '+919847000117' },
  { id: 'u_tvm_18', displayName: 'Dr. Fathima Beevi', handle: 'drfathima', phone: '+919847000118' },
  { id: 'u_tvm_19', displayName: 'Dr. Harishankar V', handle: 'drharishankar', phone: '+919847000119' },
  { id: 'u_tvm_20', displayName: 'Dr. Reena Joseph', handle: 'drreena', phone: '+919847000120' },
  { id: 'u_tvm_21', displayName: 'Dr. Vignesh Kumar', handle: 'drvignesh', phone: '+919847000121' },
  { id: 'u_tvm_22', displayName: 'Dr. Parvathy S', handle: 'drparvathy', phone: '+919847000122' },
].map((u) => ({
  ...u,
  country: 'India',
  countryCode: 'IN',
  state: 'Kerala',
  district: 'Thiruvananthapuram',
  lastLatitude: 8.555,
  lastLongitude: 76.895,
  isVerified: true,
  isActive: true,
}));

// 32 additional medical establishments (med_fac_17..med_fac_48) bringing total to 48!
// Covers all 26 MedSpecialty categories, all 12 MedFacilityTypes, multiple competing clinics
// per popular category, morning/afternoon/evening/24x7 windows, and Kochi Infopark cluster.
const EXTRA_FACILITIES = [
  {
    id: 'med_fac_17',
    ownerId: 'u_tvm_17',
    name: 'Sreekaryam ENT, Sinus & Allergy Centre',
    facilityType: 'CLINIC',
    primarySpecialty: 'ENT',
    specialties: ['ENT', 'AUDIOLOGY'],
    registrationNo: 'KL-TVM-CLN-2023-1101',
    description: 'Endoscopic sinus, pediatric ear care, allergy testing, and tinnitus clinic near CET/Sreekaryam Jn.',
    address: '1st Floor, Sreevalsam Plaza, Sreekaryam',
    locality: 'Sreekaryam',
    district: 'Thiruvananthapuram',
    lat: 8.5494,
    lng: 76.9154,
    phone: '+914712591101',
    whatsappPhone: '+919847000117',
    amenities: ['AC Waiting', 'Parking', 'UPI Accepted', 'Endoscopy'],
    rating: 4.8,
    reviewCount: 42,
    appointmentsCount: 61,
  },
  {
    id: 'med_fac_18',
    ownerId: 'u_tvm_18',
    name: 'Pattom Voice, Throat & Micro-Ear Clinic',
    facilityType: 'CLINIC',
    primarySpecialty: 'ENT',
    specialties: ['ENT'],
    registrationNo: 'KL-TVM-CLN-2022-1102',
    description: 'Evening specialist ENT chamber near Pattom Traffic Junction focusing on tonsils, snoring, and vertigo.',
    address: 'Pattom Kowdiar Rd, Near LIC Office, Pattom',
    locality: 'Pattom',
    district: 'Thiruvananthapuram',
    lat: 8.5226,
    lng: 76.9428,
    phone: '+914712441102',
    whatsappPhone: '+919847000118',
    amenities: ['UPI Accepted', 'Wheelchair Access', 'Pharmacy Attached'],
    rating: 4.7,
    reviewCount: 31,
    appointmentsCount: 54,
  },
  {
    id: 'med_fac_19',
    ownerId: 'u_tvm_01',
    name: 'Ulloor ClearBreathe ENT & Vertigo Care',
    facilityType: 'CLINIC',
    primarySpecialty: 'ENT',
    specialties: ['ENT', 'PULMONOLOGY'],
    registrationNo: 'KL-TVM-CLN-2024-1103',
    description: 'Walk-in and booked slots for ear infections, nasal polyps, and allergic rhinitis near Medical College.',
    address: 'Medical College – Ulloor Bypass Jn',
    locality: 'Ulloor',
    district: 'Thiruvananthapuram',
    lat: 8.5324,
    lng: 76.9296,
    phone: '+914712551103',
    amenities: ['Parking', 'UPI Accepted', 'Sunday Open'],
    rating: 4.6,
    reviewCount: 19,
    appointmentsCount: 28,
  },
  {
    id: 'med_fac_20',
    ownerId: 'u_tvm_19',
    name: 'Kulathoor Pearl Dental & Emergency RCT Clinic',
    facilityType: 'DENTAL_CLINIC',
    primarySpecialty: 'DENTAL',
    specialties: ['DENTAL'],
    registrationNo: 'KL-TVM-DEN-2023-1201',
    description: 'Late-evening toothache emergency care, single-sitting root canal, ceramic crowns, and scaling.',
    address: 'Opposite Kulathoor Jn Bus Stop, Kazhakkoottam Rd',
    locality: 'Kulathoor',
    district: 'Thiruvananthapuram',
    lat: 8.5529,
    lng: 76.8781,
    phone: '+914712412201',
    whatsappPhone: '+919847000119',
    amenities: ['Digital X-Ray', 'Evening Slots', 'UPI Accepted', 'Parking'],
    rating: 4.9,
    reviewCount: 57,
    appointmentsCount: 92,
  },
  {
    id: 'med_fac_21',
    ownerId: 'u_tvm_20',
    name: 'Karyavattom Kids & Family Dental Hub',
    facilityType: 'DENTAL_CLINIC',
    primarySpecialty: 'DENTAL',
    specialties: ['DENTAL', 'PEDIATRICS'],
    registrationNo: 'KL-TVM-DEN-2024-1202',
    description: 'Friendly pediatric dentistry, braces, fluoride sealants, and wisdom tooth surgery near University Campus.',
    address: 'Karyavattom Campus Junction',
    locality: 'Karyavattom',
    district: 'Thiruvananthapuram',
    lat: 8.5662,
    lng: 76.8895,
    phone: '+914712412202',
    amenities: ['Kid Friendly', 'Parking', 'UPI Accepted'],
    rating: 4.8,
    reviewCount: 26,
    appointmentsCount: 44,
  },
  {
    id: 'med_fac_22',
    ownerId: 'u_tvm_21',
    name: 'Ambalamukku Braces & Laser Smile Studio',
    facilityType: 'DENTAL_CLINIC',
    primarySpecialty: 'DENTAL',
    specialties: ['DENTAL'],
    registrationNo: 'KL-TVM-DEN-2023-1203',
    description: 'Invisalign & Damon braces, laser gum contouring, and full-mouth implants.',
    address: 'Ambalamukku Junction, Kowdiar Rd',
    locality: 'Ambalamukku',
    district: 'Thiruvananthapuram',
    lat: 8.5376,
    lng: 76.9602,
    phone: '+914712432203',
    amenities: ['AC Waiting', '3D Scanner', 'Parking', 'UPI Accepted'],
    rating: 4.9,
    reviewCount: 63,
    appointmentsCount: 112,
  },
  {
    id: 'med_fac_23',
    ownerId: 'u_tvm_22',
    name: 'Kazhakkoottam Rainbow Child & Vaccination Clinic',
    facilityType: 'CLINIC',
    primarySpecialty: 'PEDIATRICS',
    specialties: ['PEDIATRICS', 'GENERAL_PHYSICIAN', 'NUTRITION'],
    registrationNo: 'KL-TVM-PED-2023-1301',
    description: 'Dedicated newborn growth tracking, painless infant immunisation, pediatric nebulisation, and nutrition guidance.',
    address: '1st Floor, Blossom Arcade, Bypass Service Rd, Kazhakkoottam',
    locality: 'Kazhakkoottam',
    district: 'Thiruvananthapuram',
    lat: 8.5668,
    lng: 76.8712,
    phone: '+914712413301',
    whatsappPhone: '+919847000122',
    amenities: ['Vaccination Cold Chain', 'Stroller Access', 'Baby Feeding Room', 'UPI Accepted'],
    rating: 4.9,
    reviewCount: 74,
    appointmentsCount: 138,
  },
  {
    id: 'med_fac_24',
    ownerId: 'u_tvm_03',
    name: 'Kowdiar Motherhood, OBG & Fertility Clinic',
    facilityType: 'CLINIC',
    primarySpecialty: 'GYNECOLOGY',
    specialties: ['GYNECOLOGY', 'PEDIATRICS'],
    registrationNo: 'KL-TVM-OBG-2022-1401',
    description: 'Antenatal checkups, PCOS care, adolescent health, high-risk pregnancy guidance, and lactation support.',
    address: 'Devaswom Board Jn, Kowdiar',
    locality: 'Kowdiar',
    district: 'Thiruvananthapuram',
    lat: 8.5239,
    lng: 76.9612,
    phone: '+914712314401',
    amenities: ['Women Doctor', 'Pharmacy Attached', 'Wheelchair Access', 'UPI Accepted'],
    rating: 4.8,
    reviewCount: 49,
    appointmentsCount: 87,
  },
  {
    id: 'med_fac_25',
    ownerId: 'u_tvm_04',
    name: 'Ulloor Heartbeat Cardiology & Echo Centre',
    facilityType: 'CLINIC',
    primarySpecialty: 'CARDIOLOGY',
    specialties: ['CARDIOLOGY', 'DIABETOLOGY'],
    registrationNo: 'KL-TVM-CRD-2023-1501',
    description: 'Senior cardiologist consultations with 12-lead ECG, 2D Echo, TMT stress testing, and Holter monitoring.',
    address: 'Opposite SUT Academy Rd, Ulloor',
    locality: 'Ulloor',
    district: 'Thiruvananthapuram',
    lat: 8.5298,
    lng: 76.9325,
    phone: '+914712445501',
    amenities: ['ECG', '2D Echo', 'Wheelchair Access', 'Parking', 'UPI Accepted'],
    rating: 4.9,
    reviewCount: 58,
    appointmentsCount: 95,
  },
  {
    id: 'med_fac_26',
    ownerId: 'u_tvm_05',
    name: 'Medical College Chest, Asthma & Allergy Care',
    facilityType: 'CLINIC',
    primarySpecialty: 'PULMONOLOGY',
    specialties: ['PULMONOLOGY', 'GENERAL_PHYSICIAN'],
    registrationNo: 'KL-TVM-PUL-2023-1601',
    description: 'Spirometry lung function test, chronic cough & post-viral wheezing clinic, sleep apnea screening.',
    address: 'Chalai Kuzhi Rd, Near Medical College PO',
    locality: 'Medical College',
    district: 'Thiruvananthapuram',
    lat: 8.5232,
    lng: 76.9288,
    phone: '+914712556601',
    amenities: ['Spirometry', 'Nebulisation Bay', 'UPI Accepted'],
    rating: 4.7,
    reviewCount: 23,
    appointmentsCount: 41,
  },
  {
    id: 'med_fac_27',
    ownerId: 'u_tvm_06',
    name: 'Pattom Gastro, Liver & Endoscopy Clinic',
    facilityType: 'CLINIC',
    primarySpecialty: 'GASTROENTEROLOGY',
    specialties: ['GASTROENTEROLOGY'],
    registrationNo: 'KL-TVM-GAS-2024-1701',
    description: 'Consultations for chronic acidity, fatty liver, IBS, ultrasound screening, and dietary management.',
    address: 'Plamoodu – Pattom Main Rd',
    locality: 'Pattom',
    district: 'Thiruvananthapuram',
    lat: 8.5186,
    lng: 76.9442,
    phone: '+914712327701',
    amenities: ['Parking', 'AC Waiting', 'UPI Accepted'],
    rating: 4.8,
    reviewCount: 28,
    appointmentsCount: 39,
  },
  {
    id: 'med_fac_28',
    ownerId: 'u_tvm_07',
    name: 'Kesavadasapuram Neuro, Migraine & Vertigo Clinic',
    facilityType: 'CLINIC',
    primarySpecialty: 'NEUROLOGY',
    specialties: ['NEUROLOGY', 'PHYSIOTHERAPY'],
    registrationNo: 'KL-TVM-NEU-2023-1801',
    description: 'Evening neurology consultations for migraine, cervical spondylosis, neuropathy, and stroke rehab.',
    address: 'MC Road, Kesavadasapuram Junction',
    locality: 'Kesavadasapuram',
    district: 'Thiruvananthapuram',
    lat: 8.5322,
    lng: 76.9401,
    phone: '+914712548801',
    amenities: ['Wheelchair Access', 'Parking', 'UPI Accepted'],
    rating: 4.8,
    reviewCount: 35,
    appointmentsCount: 53,
  },
  {
    id: 'med_fac_29',
    ownerId: 'u_tvm_08',
    name: 'Technopark MindWell Psychiatry & Counselling Hub',
    facilityType: 'CLINIC',
    primarySpecialty: 'PSYCHIATRY',
    specialties: ['PSYCHIATRY'],
    registrationNo: 'KL-TVM-PSY-2024-1901',
    description: 'Confidential stress burnout, anxiety, sleep therapy, and CBT consultations for IT professionals & students.',
    address: 'Attinkuzhy Rd, Near Technopark Phase III',
    locality: 'Technopark',
    district: 'Thiruvananthapuram',
    lat: 8.5521,
    lng: 76.8856,
    phone: '+914712709901',
    amenities: ['Private Lounge', 'Weekend Slots', 'UPI Accepted'],
    rating: 4.9,
    reviewCount: 44,
    appointmentsCount: 67,
  },
  {
    id: 'med_fac_30',
    ownerId: 'u_tvm_09',
    name: 'Ulloor Kidney Stone & Urology Care',
    facilityType: 'CLINIC',
    primarySpecialty: 'UROLOGY',
    specialties: ['UROLOGY'],
    registrationNo: 'KL-TVM-URO-2023-2001',
    description: 'Uroflowmetry, kidney stone management, UTI treatment, and prostate wellness consultations.',
    address: 'Prasanth Nagar Rd, Ulloor',
    locality: 'Ulloor',
    district: 'Thiruvananthapuram',
    lat: 8.5364,
    lng: 76.9242,
    phone: '+914712440001',
    amenities: ['Lab Attached', 'Parking', 'UPI Accepted'],
    rating: 4.7,
    reviewCount: 22,
    appointmentsCount: 34,
  },
  {
    id: 'med_fac_31',
    ownerId: 'u_tvm_10',
    name: 'Kulathoor NutriLife Diet & Diabetes Reversal Clinic',
    facilityType: 'CLINIC',
    primarySpecialty: 'NUTRITION',
    specialties: ['NUTRITION', 'DIABETOLOGY'],
    registrationNo: 'KL-TVM-NUT-2024-2101',
    description: 'Personalized Kerala-diet PCOS, gestational diabetes, lipid control & metabolic fitness plans.',
    address: 'Arasummoodu, Kulathoor',
    locality: 'Kulathoor',
    district: 'Thiruvananthapuram',
    lat: 8.5561,
    lng: 76.8705,
    phone: '+914712412101',
    amenities: ['Body Composition Scan', 'Evening Slots', 'UPI Accepted'],
    rating: 4.8,
    reviewCount: 27,
    appointmentsCount: 48,
  },
  {
    id: 'med_fac_32',
    ownerId: 'u_tvm_11',
    name: 'Sreekaryam SoundWave Speech & Hearing Centre',
    facilityType: 'CLINIC',
    primarySpecialty: 'AUDIOLOGY',
    specialties: ['AUDIOLOGY', 'ENT'],
    registrationNo: 'KL-TVM-AUD-2023-2201',
    description: 'Audiometry, digital hearing aid trials, BERA, and pediatric speech & fluency therapy.',
    address: 'Pangappara – Sreekaryam Main Rd',
    locality: 'Pangappara',
    district: 'Thiruvananthapuram',
    lat: 8.5592,
    lng: 76.9062,
    phone: '+914712592201',
    amenities: ['Soundproof Booth', 'Wheelchair Access', 'UPI Accepted'],
    rating: 4.8,
    reviewCount: 19,
    appointmentsCount: 29,
  },
  {
    id: 'med_fac_33',
    ownerId: 'u_tvm_12',
    name: 'Menamkulam Evening Token Care — Dr. Thomas Clinic',
    facilityType: 'CLINIC',
    primarySpecialty: 'GENERAL_PHYSICIAN',
    specialties: ['GENERAL_PHYSICIAN', 'PEDIATRICS'],
    registrationNo: 'KL-TVM-GEN-2021-2301',
    description: 'Popular neighborhood morning + evening OP token clinic with nebulisation, IV hydration & fever blood spot check.',
    address: 'KINFRA Film & Video Park Rd, Menamkulam',
    locality: 'Menamkulam',
    district: 'Thiruvananthapuram',
    lat: 8.5635,
    lng: 76.8548,
    phone: '+914712412301',
    amenities: ['Live OP Token Queue', 'Pharmacy Attached', 'UPI Accepted'],
    rating: 4.8,
    reviewCount: 84,
    appointmentsCount: 215,
  },
  {
    id: 'med_fac_34',
    ownerId: 'u_tvm_13',
    name: 'Chanthavila Janaseva General Polyclinic',
    facilityType: 'POLYCLINIC',
    primarySpecialty: 'GENERAL_PHYSICIAN',
    specialties: ['GENERAL_PHYSICIAN', 'ORTHOPEDICS', 'DERMATOLOGY', 'DIAGNOSTIC_LAB'],
    registrationNo: 'KL-TVM-POL-2022-2401',
    description: 'Affordable family GP, ortho wound dressing, ECG & blood sample collection counter in Chanthavila.',
    address: 'Chanthavila Junction, MC–Kazhakkoottam Link Rd',
    locality: 'Chanthavila',
    district: 'Thiruvananthapuram',
    lat: 8.5844,
    lng: 76.8902,
    phone: '+914712592401',
    amenities: ['Lab Attached', 'Wheelchair Access', 'Parking', 'UPI Accepted'],
    rating: 4.7,
    reviewCount: 41,
    appointmentsCount: 109,
  },
  // Competing Diagnostic Labs + Scan & Imaging Centers (for price comparison & Home Sample Collection!)
  {
    id: 'med_fac_35',
    ownerId: 'u_tvm_14',
    name: 'Sreekaryam DDRC Precision Diagnostics & Home Lab',
    facilityType: 'DIAGNOSTIC_LAB',
    primarySpecialty: 'DIAGNOSTIC_LAB',
    specialties: ['DIAGNOSTIC_LAB', 'SCAN_IMAGING'],
    registrationNo: 'KL-TVM-LAB-2022-2501',
    description: 'NABL-standard pathology lab offering 6 AM fasting home sample collection, ECG, and same-day PDF reports.',
    address: 'Chavadimukku Jn, Sreekaryam',
    locality: 'Sreekaryam',
    district: 'Thiruvananthapuram',
    lat: 8.5542,
    lng: 76.9125,
    phone: '+914712592501',
    whatsappPhone: '+919847000114',
    amenities: ['Home Sample Collection', 'Online PDF Report', '6 AM Opening', 'UPI Accepted'],
    is24x7: false,
    homeVisitSupported: true,
    rating: 4.8,
    reviewCount: 68,
    appointmentsCount: 145,
  },
  {
    id: 'med_fac_36',
    ownerId: 'u_tvm_15',
    name: 'Medical College MetroMRI, CT & Digital Scan Centre',
    facilityType: 'SCAN_CENTER',
    primarySpecialty: 'SCAN_IMAGING',
    specialties: ['SCAN_IMAGING', 'DIAGNOSTIC_LAB'],
    registrationNo: 'KL-TVM-SCN-2023-2601',
    description: '3T MRI, 128-slice CT, Doppler Ultrasound, Digital OPG Dental X-Ray & 24x7 trauma radiology near Medical College.',
    address: 'Kumarapuram Junction, Near Govt Medical College',
    locality: 'Kumarapuram',
    district: 'Thiruvananthapuram',
    lat: 8.5194,
    lng: 76.9299,
    phone: '+914712552601',
    amenities: ['24x7 Scans', 'Wheelchair Access', 'Parking', 'CD + App Report', 'UPI Accepted'],
    is24x7: true,
    emergencySupported: true,
    homeVisitSupported: false,
    rating: 4.9,
    reviewCount: 103,
    appointmentsCount: 230,
  },
  {
    id: 'med_fac_37',
    ownerId: 'u_tvm_16',
    name: 'Ulloor HindLabs Diagnostic & Home Phlebotomy Hub',
    facilityType: 'DIAGNOSTIC_LAB',
    primarySpecialty: 'DIAGNOSTIC_LAB',
    specialties: ['DIAGNOSTIC_LAB'],
    registrationNo: 'KL-TVM-LAB-2024-2701',
    description: 'Subsidized govt-partnered lab rates on CBC, HbA1c, Thyroid, Vitamin D & fever panels with home collection.',
    address: 'Ulloor Medical College Bypass, Near KSRTC Bus Bay',
    locality: 'Ulloor',
    district: 'Thiruvananthapuram',
    lat: 8.5345,
    lng: 76.9278,
    phone: '+914712442701',
    amenities: ['Budget Tariffs', 'Home Sample Collection', 'UPI Accepted'],
    homeVisitSupported: true,
    rating: 4.7,
    reviewCount: 51,
    appointmentsCount: 120,
  },
  // Competing 24x7 & Night Pharmacies
  {
    id: 'med_fac_38',
    ownerId: 'u_tvm_17',
    name: 'Technopark Phase III 24x7 Care Pharmacy',
    facilityType: 'PHARMACY',
    primarySpecialty: 'PHARMACY',
    specialties: ['PHARMACY'],
    registrationNo: 'KL-TVM-PHM-2023-2801',
    description: '24-hour chemist with cold-chain insulin storage, Nebulizer kits, and instant WhatsApp/app Rx pre-pack.',
    address: 'Kulathoor Technopark Bypass, Opposite Infosys Gate',
    locality: 'Kulathoor',
    district: 'Thiruvananthapuram',
    lat: 8.5504,
    lng: 76.8762,
    phone: '+914712702801',
    whatsappPhone: '+919847000117',
    amenities: ['Open 24x7', 'Rx Pre-Pack', 'Insulin Cold Storage', 'Home Delivery', 'UPI Accepted'],
    is24x7: true,
    emergencySupported: true,
    homeVisitSupported: true,
    rating: 4.8,
    reviewCount: 47,
    appointmentsCount: 0,
  },
  {
    id: 'med_fac_39',
    ownerId: 'u_tvm_18',
    name: 'Medical College NightAid Pharmacy & Surgicals',
    facilityType: 'PHARMACY',
    primarySpecialty: 'PHARMACY',
    specialties: ['PHARMACY'],
    registrationNo: 'KL-TVM-PHM-2021-2901',
    description: '24x7 hospital-grade surgical supplies, rare cardiac/neuro prescriptions, IV fluids & orthopedic braces.',
    address: 'Medical College Junction Main Gate',
    locality: 'Medical College',
    district: 'Thiruvananthapuram',
    lat: 8.5245,
    lng: 76.9271,
    phone: '+914712552901',
    amenities: ['Open 24x7', 'Rare Meds Stock', 'Surgical Kits', 'UPI Accepted'],
    is24x7: true,
    emergencySupported: true,
    rating: 4.9,
    reviewCount: 112,
    appointmentsCount: 0,
  },
  // Medical Equipment Rentals & Home Care Nursing Agencies
  {
    id: 'med_fac_40',
    ownerId: 'u_tvm_19',
    name: 'Travancore MedEquip Rentals — Oxygen, Beds & Wheelchairs',
    facilityType: 'MEDICAL_EQUIPMENT',
    primarySpecialty: 'HOME_CARE',
    specialties: ['HOME_CARE'],
    registrationNo: 'KL-TVM-EQP-2023-3001',
    description: 'Daily & monthly rentals for 5L/10L Oxygen Concentrators, Fowler hospital beds, CPAP/BiPAP, and folding wheelchairs with 2-hour delivery.',
    address: 'Pallippuram – Kazhakkoottam NH Bypass',
    locality: 'Kazhakkoottam',
    district: 'Thiruvananthapuram',
    lat: 8.5754,
    lng: 76.8672,
    phone: '+914712413001',
    whatsappPhone: '+919847000119',
    amenities: ['2-Hr Home Setup', 'Sanitized Devices', 'Rent or Buy', 'UPI Accepted'],
    homeVisitSupported: true,
    rating: 4.8,
    reviewCount: 38,
    appointmentsCount: 18,
  },
  {
    id: 'med_fac_41',
    ownerId: 'u_tvm_20',
    name: 'Prana Care Home Nursing, Physio & Elder Support',
    facilityType: 'HOME_CARE_AGENCY',
    primarySpecialty: 'HOME_CARE',
    specialties: ['HOME_CARE', 'PHYSIOTHERAPY'],
    registrationNo: 'KL-TVM-HMC-2024-3101',
    description: 'Verified GNM nurses for post-op dressing, catheter/ryles-tube care, IV antibiotics, palliative support & geriatric physiotherapy at home.',
    address: '2nd Floor, Nalanda Complex, Ulloor',
    locality: 'Ulloor',
    district: 'Thiruvananthapuram',
    lat: 8.5382,
    lng: 76.9344,
    phone: '+914712443101',
    whatsappPhone: '+919847000120',
    amenities: ['Home Visits', 'Female Nurses', 'Daily / Monthly Plans', 'UPI Accepted'],
    homeVisitSupported: true,
    rating: 4.9,
    reviewCount: 52,
    appointmentsCount: 24,
  },
  // Additional 24x7 Casualty & Eye/Ortho/AYUSH/Vet across neighborhood
  {
    id: 'med_fac_42',
    ownerId: 'u_tvm_21',
    name: 'Sreekaryam 24x7 Urgent Care, Fracture & Dressing ER',
    facilityType: 'EMERGENCY_CENTER',
    primarySpecialty: 'EMERGENCY_CARE',
    specialties: ['EMERGENCY_CARE', 'ORTHOPEDICS', 'GENERAL_PHYSICIAN'],
    registrationNo: 'KL-TVM-ER-2023-3201',
    description: 'Round-the-clock trauma dressing, suturing, snake/dog-bite vaccination, plaster cast & ambulance coordination.',
    address: 'Near Engineering College Gate, Sreekaryam',
    locality: 'Sreekaryam',
    district: 'Thiruvananthapuram',
    lat: 8.5468,
    lng: 76.9098,
    phone: '+914712593201',
    amenities: ['Open 24x7', 'BLS Ambulance', 'Suturing & POP', 'X-Ray On-Site'],
    is24x7: true,
    emergencySupported: true,
    rating: 4.7,
    reviewCount: 44,
    appointmentsCount: 162,
  },
  {
    id: 'med_fac_43',
    ownerId: 'u_tvm_22',
    name: 'Ahalia Vision Eye & Optical Clinic — Karyavattom',
    facilityType: 'EYE_CARE',
    primarySpecialty: 'OPHTHALMOLOGY',
    specialties: ['OPHTHALMOLOGY'],
    registrationNo: 'KL-TVM-EYE-2024-3301',
    description: 'Computerized vision refraction, pediatric squint screening, glaucoma IOP check, and prescription eyewear.',
    address: 'NH-66 GreenField Rd, Karyavattom',
    locality: 'Karyavattom',
    district: 'Thiruvananthapuram',
    lat: 8.5701,
    lng: 76.8859,
    phone: '+914712413399',
    amenities: ['Optical Showroom', 'Parking', 'UPI Accepted'],
    rating: 4.8,
    reviewCount: 33,
    appointmentsCount: 59,
  },
  {
    id: 'med_fac_44',
    ownerId: 'u_tvm_02',
    name: 'Attingal Highway Multi-Specialty Clinic & Lab',
    facilityType: 'POLYCLINIC',
    primarySpecialty: 'GENERAL_PHYSICIAN',
    specialties: ['GENERAL_PHYSICIAN', 'ENT', 'DENTAL', 'DIAGNOSTIC_LAB'],
    registrationNo: 'KL-TVM-POL-2023-3401',
    description: 'Morning & evening GP, ENT & Dental slots serving Kazhakkoottam-North / Pallippuram / Attingal corridor.',
    address: 'Moonnumukku Junction, Attingal',
    locality: 'Attingal',
    district: 'Thiruvananthapuram',
    lat: 8.6952,
    lng: 76.8151,
    phone: '+914702623401',
    amenities: ['Parking', 'Lab Attached', 'UPI Accepted'],
    rating: 4.7,
    reviewCount: 29,
    appointmentsCount: 77,
  },
  {
    id: 'med_fac_45',
    ownerId: 'u_tvm_04',
    name: 'Varkala Coastal Pet & Veterinary Wellness Clinic',
    facilityType: 'VETERINARY_CLINIC',
    primarySpecialty: 'VETERINARY',
    specialties: ['VETERINARY'],
    registrationNo: 'KL-TVM-VET-2024-3501',
    description: 'Pet vaccination, parvovirus care, grooming & emergency vet visits around northern Trivandrum coast.',
    address: 'Temple Rd, Sivagiri Jn, Varkala',
    locality: 'Varkala',
    district: 'Thiruvananthapuram',
    lat: 8.7379,
    lng: 76.7163,
    phone: '+914702603501',
    amenities: ['Emergency Vet', 'Pet Boarding', 'UPI Accepted'],
    homeVisitSupported: true,
    rating: 4.8,
    reviewCount: 25,
    appointmentsCount: 41,
  },
  // Kochi Infopark / Kakkanad regional cluster
  {
    id: 'med_fac_46',
    ownerId: 'u_tvm_05',
    name: 'Kakkanad Infopark ENT & Dental Polyclinic',
    facilityType: 'POLYCLINIC',
    primarySpecialty: 'ENT',
    specialties: ['ENT', 'DENTAL', 'GENERAL_PHYSICIAN'],
    registrationNo: 'KL-EKM-POL-2024-4001',
    description: 'Same-day ENT, Dental & General Physician slots right outside Infopark Phase I, Kakkanad.',
    address: 'Athani – Infopark Expressway, Kakkanad',
    locality: 'Kakkanad',
    district: 'Ernakulam',
    lat: 10.0159,
    lng: 76.3419,
    phone: '+914842424001',
    amenities: ['AC Waiting', 'Parking', 'UPI Accepted'],
    rating: 4.8,
    reviewCount: 39,
    appointmentsCount: 68,
  },
  {
    id: 'med_fac_47',
    ownerId: 'u_tvm_06',
    name: 'Edappally 24x7 MedCare Pharmacy & Lab',
    facilityType: 'PHARMACY',
    primarySpecialty: 'PHARMACY',
    specialties: ['PHARMACY', 'DIAGNOSTIC_LAB'],
    registrationNo: 'KL-EKM-PHM-2023-4002',
    description: '24x7 chemist & fasting morning blood collection near Edappally Toll.',
    address: 'NH-66 Edappally Toll Junction',
    locality: 'Edappally',
    district: 'Ernakulam',
    lat: 10.0261,
    lng: 76.3125,
    phone: '+914842344002',
    amenities: ['Open 24x7', 'Home Sample Collection', 'UPI Accepted'],
    is24x7: true,
    homeVisitSupported: true,
    rating: 4.8,
    reviewCount: 64,
    appointmentsCount: 0,
  },
  {
    id: 'med_fac_48',
    ownerId: 'u_tvm_07',
    name: 'Kakkanad Kairali Ayurveda & Spine Care',
    facilityType: 'AYUSH_CENTER',
    primarySpecialty: 'AYURVEDA',
    specialties: ['AYURVEDA', 'PHYSIOTHERAPY'],
    registrationNo: 'KL-EKM-AYU-2024-4003',
    description: 'Kizhi, Abhyanga, disc-bulge marma & IT-ergonomic neck/back rehabilitation in Kakkanad.',
    address: 'Seaport–Airport Rd, Kakkanad',
    locality: 'Kakkanad',
    district: 'Ernakulam',
    lat: 10.0085,
    lng: 76.3489,
    phone: '+914842424003',
    amenities: ['Therapy Suites', 'Herbal Dispensary', 'UPI Accepted'],
    rating: 4.9,
    reviewCount: 45,
    appointmentsCount: 52,
  },
];

// Doctors across the new clinical facilities (skipping non-doctor service-only pharmacies/labs cleanly except lab/equipment where relevant)
const EXTRA_DOCTORS = [
  { id: 'med_doc_20', facilityId: 'med_fac_17', name: 'Dr. Sreekumar Pillai', qualification: 'MBBS, MS (ENT)', specialty: 'ENT', councilRegNo: 'TCMC-38411', experienceYears: 14, consultationFee: 350, followUpFee: 150, bookingMode: 'TIME_SLOT', slotDurationMin: 15, currentServingToken: 0, delayMinutes: 0 },
  { id: 'med_doc_21', facilityId: 'med_fac_18', name: 'Dr. Fathima Beevi', qualification: 'MBBS, DLO (ENT)', specialty: 'ENT', councilRegNo: 'TCMC-42908', experienceYears: 9, consultationFee: 450, followUpFee: 200, bookingMode: 'TIME_SLOT', slotDurationMin: 15, currentServingToken: 0, delayMinutes: 0 },
  { id: 'med_doc_22', facilityId: 'med_fac_19', name: 'Dr. Naveen Chacko', qualification: 'MBBS, MS (ENT), DNB', specialty: 'ENT', councilRegNo: 'TCMC-46112', experienceYears: 8, consultationFee: 300, followUpFee: 150, bookingMode: 'BOTH', slotDurationMin: 15, currentServingToken: 3, delayMinutes: 0 },
  { id: 'med_doc_23', facilityId: 'med_fac_20', name: 'Dr. Harishankar V', qualification: 'BDS, MDS (Endodontics)', specialty: 'DENTAL', councilRegNo: 'KDC-14820', experienceYears: 10, consultationFee: 300, followUpFee: 0, bookingMode: 'TIME_SLOT', slotDurationMin: 20, currentServingToken: 0, delayMinutes: 0 },
  { id: 'med_doc_24', facilityId: 'med_fac_21', name: 'Dr. Reena Joseph', qualification: 'BDS, MDS (Pedodontics)', specialty: 'DENTAL', councilRegNo: 'KDC-16204', experienceYears: 7, consultationFee: 250, followUpFee: 100, bookingMode: 'TIME_SLOT', slotDurationMin: 20, currentServingToken: 0, delayMinutes: 0 },
  { id: 'med_doc_25', facilityId: 'med_fac_22', name: 'Dr. Vignesh Kumar', qualification: 'BDS, MDS (Orthodontics)', specialty: 'DENTAL', councilRegNo: 'KDC-13199', experienceYears: 12, consultationFee: 400, followUpFee: 150, bookingMode: 'TIME_SLOT', slotDurationMin: 20, currentServingToken: 0, delayMinutes: 0 },
  { id: 'med_doc_26', facilityId: 'med_fac_23', name: 'Dr. Parvathy S', qualification: 'MBBS, MD (Pediatrics)', specialty: 'PEDIATRICS', councilRegNo: 'TCMC-49201', experienceYears: 11, consultationFee: 350, followUpFee: 150, bookingMode: 'TIME_SLOT', slotDurationMin: 15, currentServingToken: 0, delayMinutes: 0 },
  { id: 'med_doc_27', facilityId: 'med_fac_24', name: 'Dr. Nandini Kurup', qualification: 'MBBS, MS (OBG)', specialty: 'GYNECOLOGY', councilRegNo: 'TCMC-40218', experienceYears: 15, consultationFee: 500, followUpFee: 250, bookingMode: 'TIME_SLOT', slotDurationMin: 15, currentServingToken: 0, delayMinutes: 0 },
  { id: 'med_doc_28', facilityId: 'med_fac_25', name: 'Dr. Rajeshwar Nair', qualification: 'MD, DM (Cardiology)', specialty: 'CARDIOLOGY', councilRegNo: 'TCMC-31890', experienceYears: 18, consultationFee: 650, followUpFee: 300, bookingMode: 'TIME_SLOT', slotDurationMin: 15, currentServingToken: 0, delayMinutes: 0 },
  { id: 'med_doc_29', facilityId: 'med_fac_26', name: 'Dr. Shameer Ali', qualification: 'MBBS, MD (Pulmonary Med)', specialty: 'PULMONOLOGY', councilRegNo: 'TCMC-45102', experienceYears: 10, consultationFee: 400, followUpFee: 200, bookingMode: 'TIME_SLOT', slotDurationMin: 15, currentServingToken: 0, delayMinutes: 0 },
  { id: 'med_doc_30', facilityId: 'med_fac_27', name: 'Dr. Deepak Shenoy', qualification: 'MD, DM (Gastroenterology)', specialty: 'GASTROENTEROLOGY', councilRegNo: 'TCMC-37490', experienceYears: 13, consultationFee: 600, followUpFee: 300, bookingMode: 'TIME_SLOT', slotDurationMin: 15, currentServingToken: 0, delayMinutes: 0 },
  { id: 'med_doc_31', facilityId: 'med_fac_28', name: 'Dr. Revathi Krishnan', qualification: 'MD, DM (Neurology)', specialty: 'NEUROLOGY', councilRegNo: 'TCMC-35910', experienceYears: 14, consultationFee: 650, followUpFee: 300, bookingMode: 'TIME_SLOT', slotDurationMin: 15, currentServingToken: 0, delayMinutes: 0 },
  { id: 'med_doc_32', facilityId: 'med_fac_29', name: 'Dr. Amina Rahman', qualification: 'MBBS, MD (Psychiatry)', specialty: 'PSYCHIATRY', councilRegNo: 'TCMC-50421', experienceYears: 8, consultationFee: 700, followUpFee: 400, bookingMode: 'TIME_SLOT', slotDurationMin: 30, currentServingToken: 0, delayMinutes: 0 },
  { id: 'med_doc_33', facilityId: 'med_fac_30', name: 'Dr. Mahesh Babu K', qualification: 'MS, MCh (Urology)', specialty: 'UROLOGY', councilRegNo: 'TCMC-39804', experienceYears: 12, consultationFee: 550, followUpFee: 250, bookingMode: 'TIME_SLOT', slotDurationMin: 15, currentServingToken: 0, delayMinutes: 0 },
  { id: 'med_doc_34', facilityId: 'med_fac_31', name: 'Ms. Keerthana Menon', qualification: 'MSc Clinical Nutrition, CDE', specialty: 'NUTRITION', councilRegNo: 'IDA-KL-2190', experienceYears: 6, consultationFee: 450, followUpFee: 250, bookingMode: 'TIME_SLOT', slotDurationMin: 30, currentServingToken: 0, delayMinutes: 0 },
  { id: 'med_doc_35', facilityId: 'med_fac_32', name: 'Ms. Anju Varghese', qualification: 'MASLP (Audiology & Speech)', specialty: 'AUDIOLOGY', councilRegNo: 'RCI-A64219', experienceYears: 8, consultationFee: 400, followUpFee: 200, bookingMode: 'TIME_SLOT', slotDurationMin: 20, currentServingToken: 0, delayMinutes: 0 },
  { id: 'med_doc_36', facilityId: 'med_fac_33', name: 'Dr. Mathew Thomas', qualification: 'MBBS, DFM', specialty: 'GENERAL_PHYSICIAN', councilRegNo: 'TCMC-34112', experienceYears: 16, consultationFee: 200, followUpFee: 100, bookingMode: 'TOKEN_QUEUE', slotDurationMin: 10, currentServingToken: 6, delayMinutes: 0 },
  { id: 'med_doc_37', facilityId: 'med_fac_34', name: 'Dr. Gopika Suresh', qualification: 'MBBS (Family Medicine)', specialty: 'GENERAL_PHYSICIAN', councilRegNo: 'TCMC-52398', experienceYears: 6, consultationFee: 250, followUpFee: 100, bookingMode: 'BOTH', slotDurationMin: 15, currentServingToken: 2, delayMinutes: 0 },
  { id: 'med_doc_38', facilityId: 'med_fac_41', name: 'Nurse Maya Devi (Care Lead)', qualification: 'BSc Nursing, ICU & Geriatric', specialty: 'HOME_CARE', councilRegNo: 'KNMC-88412', experienceYears: 11, consultationFee: 500, followUpFee: 400, bookingMode: 'TIME_SLOT', slotDurationMin: 30, currentServingToken: 0, delayMinutes: 0 },
  { id: 'med_doc_39', facilityId: 'med_fac_42', name: 'Dr. Arun Raj S', qualification: 'MBBS, MRCEM (Emergency Med)', specialty: 'EMERGENCY_CARE', councilRegNo: 'TCMC-48912', experienceYears: 9, consultationFee: 350, followUpFee: 150, bookingMode: 'BOTH', slotDurationMin: 20, currentServingToken: 3, delayMinutes: 0 },
  { id: 'med_doc_40', facilityId: 'med_fac_43', name: 'Dr. Kavitha Balan', qualification: 'MBBS, DO (Ophthalmology)', specialty: 'OPHTHALMOLOGY', councilRegNo: 'TCMC-44290', experienceYears: 10, consultationFee: 300, followUpFee: 150, bookingMode: 'TIME_SLOT', slotDurationMin: 15, currentServingToken: 0, delayMinutes: 0 },
  { id: 'med_doc_41', facilityId: 'med_fac_44', name: 'Dr. Prasad G', qualification: 'MBBS, MD (General Med)', specialty: 'GENERAL_PHYSICIAN', councilRegNo: 'TCMC-36721', experienceYears: 13, consultationFee: 250, followUpFee: 100, bookingMode: 'BOTH', slotDurationMin: 15, currentServingToken: 4, delayMinutes: 0 },
  { id: 'med_doc_42', facilityId: 'med_fac_45', name: 'Dr. Noel Sebastian', qualification: 'BVSc & AH, MVSc', specialty: 'VETERINARY', councilRegNo: 'KSVC-4109', experienceYears: 7, consultationFee: 350, followUpFee: 150, bookingMode: 'TIME_SLOT', slotDurationMin: 20, currentServingToken: 0, delayMinutes: 0 },
  { id: 'med_doc_43', facilityId: 'med_fac_46', name: 'Dr. Rhea Kurian', qualification: 'MBBS, MS (ENT)', specialty: 'ENT', councilRegNo: 'TCMC-51200', experienceYears: 8, consultationFee: 400, followUpFee: 200, bookingMode: 'TIME_SLOT', slotDurationMin: 15, currentServingToken: 0, delayMinutes: 0 },
  { id: 'med_doc_44', facilityId: 'med_fac_46', name: 'Dr. Adarsh Mathew', qualification: 'BDS, MDS (Prosthodontics)', specialty: 'DENTAL', councilRegNo: 'KDC-15900', experienceYears: 9, consultationFee: 350, followUpFee: 100, bookingMode: 'TIME_SLOT', slotDurationMin: 20, currentServingToken: 0, delayMinutes: 0 },
  { id: 'med_doc_45', facilityId: 'med_fac_48', name: 'Dr. Vasudevan Namboothiri', qualification: 'BAMS, MD (Ayurveda)', specialty: 'AYURVEDA', councilRegNo: 'TCIM-19822', experienceYears: 14, consultationFee: 300, followUpFee: 150, bookingMode: 'TIME_SLOT', slotDurationMin: 20, currentServingToken: 0, delayMinutes: 0 },
];

// Build 7-day IST schedules so clinics stay active across morning, afternoon & evening
function buildScheduleRules() {
  const rules = [];
  for (const doc of EXTRA_DOCTORS) {
    const isEr24x7 = doc.facilityId === 'med_fac_42';
    for (let day = 0; day <= 6; day += 1) {
      if (isEr24x7) {
        rules.push({
          doctorId: doc.id,
          dayOfWeek: day,
          session: 'MORNING',
          startTime: '00:00',
          endTime: '23:59',
          slotDurationMin: doc.slotDurationMin,
          maxTokens: 100,
          isActive: true,
        });
        continue;
      }

      // Sunday morning hours + full evening on popular clinics
      if (day === 0) {
        rules.push({
          doctorId: doc.id,
          dayOfWeek: 0,
          session: 'MORNING',
          startTime: '09:30',
          endTime: '13:00',
          slotDurationMin: doc.slotDurationMin,
          maxTokens: 20,
          isActive: true,
        });
        rules.push({
          doctorId: doc.id,
          dayOfWeek: 0,
          session: 'EVENING',
          startTime: '16:30',
          endTime: '20:30',
          slotDurationMin: doc.slotDurationMin,
          maxTokens: 20,
          isActive: true,
        });
        continue;
      }

      rules.push({
        doctorId: doc.id,
        dayOfWeek: day,
        session: 'MORNING',
        startTime: '09:00',
        endTime: '13:00',
        slotDurationMin: doc.slotDurationMin,
        maxTokens: 30,
        isActive: true,
      });
      rules.push({
        doctorId: doc.id,
        dayOfWeek: day,
        session: 'AFTERNOON',
        startTime: '14:00',
        endTime: '16:30',
        slotDurationMin: doc.slotDurationMin,
        maxTokens: 15,
        isActive: true,
      });
      rules.push({
        doctorId: doc.id,
        dayOfWeek: day,
        session: 'EVENING',
        startTime: '16:45',
        endTime: '21:00',
        slotDurationMin: doc.slotDurationMin,
        maxTokens: 30,
        isActive: true,
      });
    }
  }
  return rules;
}

// 24 competing Diagnostic Tests across med_fac_35, med_fac_36, med_fac_37, med_fac_44
const EXTRA_TESTS = [
  { id: 'med_test_10', facilityId: 'med_fac_35', testName: 'Complete Blood Count (CBC)', category: 'BLOOD', price: 240, fastingRequired: false, reportTurnaroundHours: 4, homeCollectionAvailable: true, homeCollectionFee: 0 },
  { id: 'med_test_11', facilityId: 'med_fac_35', testName: 'HbA1c (3-Month Avg Sugar)', category: 'BLOOD', price: 420, fastingRequired: false, reportTurnaroundHours: 5, homeCollectionAvailable: true, homeCollectionFee: 0 },
  { id: 'med_test_12', facilityId: 'med_fac_35', testName: 'Thyroid Profile Total (T3, T4, TSH)', category: 'BLOOD', price: 490, fastingRequired: false, reportTurnaroundHours: 6, homeCollectionAvailable: true, homeCollectionFee: 0 },
  { id: 'med_test_13', facilityId: 'med_fac_35', testName: 'Lipid Profile & Heart Risk', category: 'CARDIAC', price: 550, fastingRequired: true, reportTurnaroundHours: 6, homeCollectionAvailable: true, homeCollectionFee: 0 },
  { id: 'med_test_14', facilityId: 'med_fac_35', testName: '12-Lead Digital ECG', category: 'CARDIAC', price: 250, fastingRequired: false, reportTurnaroundHours: 1, homeCollectionAvailable: true, homeCollectionFee: 100 },
  { id: 'med_test_15', facilityId: 'med_fac_35', testName: 'Comprehensive Health Panel (68 Params)', category: 'PANEL', price: 1499, fastingRequired: true, reportTurnaroundHours: 8, homeCollectionAvailable: true, homeCollectionFee: 0 },
  { id: 'med_test_16', facilityId: 'med_fac_35', testName: 'Fever & Dengue Combo (NS1 + Malaria + CBC)', category: 'BLOOD', price: 890, fastingRequired: false, reportTurnaroundHours: 4, homeCollectionAvailable: true, homeCollectionFee: 0 },
  { id: 'med_test_17', facilityId: 'med_fac_37', testName: 'Complete Blood Count (CBC)', category: 'BLOOD', price: 180, fastingRequired: false, reportTurnaroundHours: 6, homeCollectionAvailable: true, homeCollectionFee: 50 },
  { id: 'med_test_18', facilityId: 'med_fac_37', testName: 'HbA1c (Glycated Haemoglobin)', category: 'BLOOD', price: 320, fastingRequired: false, reportTurnaroundHours: 6, homeCollectionAvailable: true, homeCollectionFee: 50 },
  { id: 'med_test_19', facilityId: 'med_fac_37', testName: 'Thyroid TSH + FT4 Screen', category: 'BLOOD', price: 380, fastingRequired: false, reportTurnaroundHours: 8, homeCollectionAvailable: true, homeCollectionFee: 50 },
  { id: 'med_test_20', facilityId: 'med_fac_37', testName: 'Liver & Kidney Function (LFT + KFT)', category: 'PANEL', price: 690, fastingRequired: true, reportTurnaroundHours: 6, homeCollectionAvailable: true, homeCollectionFee: 0 },
  { id: 'med_test_21', facilityId: 'med_fac_37', testName: 'Vitamin D + B12 Wellness Screen', category: 'BLOOD', price: 990, fastingRequired: false, reportTurnaroundHours: 10, homeCollectionAvailable: true, homeCollectionFee: 0 },
  { id: 'med_test_22', facilityId: 'med_fac_36', testName: 'Brain / Spine 3T MRI Scan', category: 'IMAGING', price: 4800, fastingRequired: false, reportTurnaroundHours: 4, homeCollectionAvailable: false, homeCollectionFee: 0 },
  { id: 'med_test_23', facilityId: 'med_fac_36', testName: 'High-Res CT Chest / Sinus', category: 'IMAGING', price: 2400, fastingRequired: false, reportTurnaroundHours: 3, homeCollectionAvailable: false, homeCollectionFee: 0 },
  { id: 'med_test_24', facilityId: 'med_fac_36', testName: 'Digital Chest X-Ray (PA View)', category: 'IMAGING', price: 350, fastingRequired: false, reportTurnaroundHours: 1, homeCollectionAvailable: false, homeCollectionFee: 0 },
  { id: 'med_test_25', facilityId: 'med_fac_36', testName: 'Ultrasound Abdomen & Pelvis (USG)', category: 'IMAGING', price: 950, fastingRequired: true, reportTurnaroundHours: 2, homeCollectionAvailable: false, homeCollectionFee: 0 },
  { id: 'med_test_26', facilityId: 'med_fac_36', testName: '2D Echocardiography + ECG', category: 'CARDIAC', price: 1450, fastingRequired: false, reportTurnaroundHours: 2, homeCollectionAvailable: false, homeCollectionFee: 0 },
  { id: 'med_test_27', facilityId: 'med_fac_44', testName: 'Complete Blood Count (CBC)', category: 'BLOOD', price: 220, fastingRequired: false, reportTurnaroundHours: 5, homeCollectionAvailable: true, homeCollectionFee: 40 },
  { id: 'med_test_28', facilityId: 'med_fac_44', testName: 'Lipid Profile (Cholesterol)', category: 'BLOOD', price: 480, fastingRequired: true, reportTurnaroundHours: 6, homeCollectionAvailable: true, homeCollectionFee: 40 },
];

// Active test user IDs observed in Neon `teritory_db`
const TEST_USER_PROFILES = [
  { userId: 'u_akhil', displayName: 'Akhil V A', phone: '+918848793417', prefix: 'akhil', slotStart: '10:00', slotEnd: '10:15' },
  { userId: '9187f017-3c9f-4224-82ed-f03a1cfc6c1a', displayName: 'Explorer 2233', phone: '+919447112233', prefix: 'e2233', slotStart: '10:15', slotEnd: '10:30' },
  { userId: 'fe1817c0-7136-48e2-bfd5-f1422d469c67', displayName: 'Explorer 3366', phone: '+919633243366', prefix: 'e3366', slotStart: '10:30', slotEnd: '10:45' },
  { userId: 'u1', displayName: 'Arjun Nair', phone: '+919876543210', prefix: 'u1', slotStart: '10:45', slotEnd: '11:00' },
];

async function main() {
  const todayStr = istDateStr(0);
  const tomorrowStr = istDateStr(1);
  const nextWeekDate = daysFromNow(7);
  const yesterdayStr = istDateStr(-1);

  console.log(`🏥 Seeding expanded Teritory Med dataset for IST date=${todayStr}...`);
  await prisma.$connect();

  // 1. Extra doctor/facility owner accounts
  for (const user of EXTRA_USERS) {
    await prisma.user.upsert({
      where: { id: user.id },
      update: {},
      create: user,
    });
  }
  console.log(`✅ Verified ${EXTRA_USERS.length} additional owner User records.`);

  // 2. Medical Facilities
  for (const fac of EXTRA_FACILITIES) {
    await prisma.medicalFacility.upsert({
      where: { id: fac.id },
      update: {
        ...fac,
        specialties: fac.specialties,
        amenities: fac.amenities,
      },
      create: {
        ...fac,
        timezone: 'Asia/Kolkata',
        photos: ['https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=800'],
        is24x7: fac.is24x7 ?? false,
        emergencySupported: fac.emergencySupported ?? false,
        homeVisitSupported: fac.homeVisitSupported ?? false,
      },
    });
  }
  console.log(`✅ Upserted ${EXTRA_FACILITIES.length} new MedicalFacility records (med_fac_17..med_fac_48).`);

  // 3. Doctors
  for (const doc of EXTRA_DOCTORS) {
    await prisma.medicalDoctor.upsert({
      where: { id: doc.id },
      update: {
        ...doc,
        languages: ['Malayalam', 'English'],
      },
      create: {
        ...doc,
        languages: ['Malayalam', 'English'],
        isAvailableToday: true,
      },
    });
  }
  console.log(`✅ Upserted ${EXTRA_DOCTORS.length} new MedicalDoctor records.`);

  // 4. Bulk insert schedules (1 round-trip!)
  const rules = buildScheduleRules();
  const insertedRules = await prisma.doctorScheduleRule.createMany({
    data: rules,
    skipDuplicates: true,
  });
  console.log(`✅ Inserted ${insertedRules.count} DoctorScheduleRule records (${rules.length} evaluated).`);

  // 5. Diagnostic Test Catalogs
  const insertedTests = await prisma.diagnosticTestCatalog.createMany({
    data: EXTRA_TESTS,
    skipDuplicates: true,
  });
  console.log(`✅ Inserted ${insertedTests.count} new DiagnosticTestCatalog records.`);

  // 6. Seed realistic data for EVERY active test user account (`Explorer 2233`, `Explorer 3366`, `Arjun Nair`)
  for (const acct of TEST_USER_PROFILES) {
    const exists = await prisma.user.findUnique({ where: { id: acct.userId }, select: { id: true } });
    if (!exists) continue;

    const selfMemberId = `med_pat_${acct.prefix}_self`;
    const parentMemberId = `med_pat_${acct.prefix}_mom`;

    await prisma.patientMember.upsert({
      where: { id: selfMemberId },
      update: {},
      create: {
        id: selfMemberId,
        userId: acct.userId,
        name: acct.displayName,
        relation: 'Self',
        age: 29,
        gender: 'Male',
        bloodGroup: 'O_POS',
        phone: acct.phone,
        isDefault: true,
      },
    });

    await prisma.patientMember.upsert({
      where: { id: parentMemberId },
      update: {},
      create: {
        id: parentMemberId,
        userId: acct.userId,
        name: 'Sudha Devi',
        relation: 'Parent',
        age: 58,
        gender: 'Female',
        bloodGroup: 'A_POS',
        allergies: 'Sulfa drugs',
        chronicConditions: 'Mild Hypertension',
        isDefault: false,
      },
    });

    // Save 3 go-to clinics per test user
    await prisma.savedMedFacility.createMany({
      data: [
        { userId: acct.userId, facilityId: 'med_fac_01' },
        { userId: acct.userId, facilityId: 'med_fac_20' },
        { userId: acct.userId, facilityId: 'med_fac_38' },
      ],
      skipDuplicates: true,
    });

    // Donor profile
    await prisma.bloodDonorProfile.upsert({
      where: { userId: acct.userId },
      update: {},
      create: {
        userId: acct.userId,
        bloodGroup: 'O_POS',
        isAvailable: true,
        radiusKm: 15,
        lat: 8.5686,
        lng: 76.8731,
      },
    });

    // Upcoming tomorrow morning ENT appointment
    await prisma.clinicAppointment.upsert({
      where: { bookingCode: `MED-${acct.prefix.toUpperCase()}01` },
      update: {},
      create: {
        bookingCode: `MED-${acct.prefix.toUpperCase()}01`,
        facilityId: 'med_fac_17',
        doctorId: 'med_doc_20',
        userId: acct.userId,
        patientMemberId: selfMemberId,
        patientName: acct.displayName,
        patientPhone: acct.phone,
        patientAge: 29,
        patientGender: 'Male',
        appointmentDate: tomorrowStr,
        session: 'MORNING',
        slotStartTime: acct.slotStart,
        slotEndTime: acct.slotEnd,
        bookingMode: 'TIME_SLOT',
        activeSlotKey: `med_doc_20:${tomorrowStr}:${acct.slotStart}`,
        symptomsNote: 'Seasonal sinus congestion & mild ear block',
        consultationFee: 350,
        estimatedReachMin: 11,
        status: 'CONFIRMED',
      },
    }).catch(() => {}); // Safe skip if activeSlotKey already taken on shared slot

    // Completed visit + Digital Rx & Follow-up (populates Past & Rx + Health Locker!)
    await prisma.clinicAppointment.upsert({
      where: { bookingCode: `MED-${acct.prefix.toUpperCase()}02` },
      update: {},
      create: {
        bookingCode: `MED-${acct.prefix.toUpperCase()}02`,
        facilityId: 'med_fac_01',
        doctorId: 'med_doc_01',
        userId: acct.userId,
        patientMemberId: selfMemberId,
        patientName: acct.displayName,
        patientPhone: acct.phone,
        appointmentDate: yesterdayStr,
        session: 'EVENING',
        slotStartTime: '18:00',
        slotEndTime: '18:15',
        bookingMode: 'TIME_SLOT',
        symptomsNote: 'Throat pain for 2 days',
        consultationFee: 400,
        status: 'COMPLETED',
        diagnosisSummary: 'Acute viral pharyngitis — advised warm saline gargle & hydration',
        medicinesJson: [
          { name: 'Paracetamol 500mg', dosage: '1 Tab', frequency: 'SOS / Fever', duration: '3 days' },
          { name: 'Montelukast + Levocetirizine', dosage: '1 Tab', frequency: '0-0-1 Night', duration: '5 days' },
        ],
        followUpDate: nextWeekDate,
        completedAt: daysFromNow(-1),
      },
    });

    // Past & active Service Orders (Lab Home Pickup + Pharmacy Rx Quote)
    const labOrderId = `med_ord_${acct.prefix}_lab`;
    await prisma.medServiceOrder.upsert({
      where: { id: labOrderId },
      update: {},
      create: {
        id: labOrderId,
        userId: acct.userId,
        facilityId: 'med_fac_35',
        orderType: 'LAB_TEST',
        title: 'Comprehensive Health Panel (68 Params)',
        notes: 'Morning fasting blood collection',
        scheduledDate: tomorrowStr,
        scheduledWindow: '06:30 AM - 07:30 AM',
        isHomeService: true,
        lat: 8.5686,
        lng: 76.8731,
        address: 'Kazhakkoottam Junction, Thiruvananthapuram',
        quotedAmount: 1499,
        estimatedReadyMin: 480,
        status: 'CONFIRMED',
      },
    });

    const rxOrderId = `med_ord_${acct.prefix}_rx`;
    await prisma.medServiceOrder.upsert({
      where: { id: rxOrderId },
      update: {},
      create: {
        id: rxOrderId,
        userId: acct.userId,
        facilityId: 'med_fac_38',
        orderType: 'PHARMACY_RX',
        title: 'ENT Prescription — 2 Medicines',
        notes: 'Paracetamol 500mg & Montelukast-Levocetirizine strip',
        isHomeService: false,
        quotedAmount: 145,
        estimatedReadyMin: 12,
        status: 'QUOTED',
      },
    });
  }
  console.log('✅ Seeded Family Members, Saved Clinics, Bookings, Prescriptions & Orders across active test user accounts.');

  // 7. Extra Blood SOS requests (active & refreshing expiry)
  const EXTRA_SOS = [
    {
      id: 'med_sos_03',
      requesterId: 'u_tvm_17',
      bloodGroup: 'A_POS',
      unitsNeeded: 2,
      hospitalName: 'Ananthapuri Hospitals & Research Institute',
      locality: 'Chackai, NH Bypass',
      lat: 8.4945,
      lng: 76.9154,
      contactPhone: '+919847000117',
      urgency: 'CRITICAL',
      isActive: true,
      expiresAt: hoursFromNow(36),
    },
    {
      id: 'med_sos_04',
      requesterId: 'u_tvm_18',
      bloodGroup: 'AB_NEG',
      unitsNeeded: 1,
      hospitalName: 'SUT Hospital Pattom',
      locality: 'Pattom',
      lat: 8.5236,
      lng: 76.9422,
      contactPhone: '+919847000118',
      urgency: 'URGENT',
      isActive: true,
      expiresAt: hoursFromNow(48),
    },
    {
      id: 'med_sos_05',
      requesterId: 'u_tvm_19',
      bloodGroup: 'O_POS',
      unitsNeeded: 3,
      hospitalName: 'Regional Cancer Centre (RCC) Blood Bank',
      locality: 'Medical College Campus',
      lat: 8.5221,
      lng: 76.9284,
      contactPhone: '+919847000119',
      urgency: 'URGENT',
      isActive: true,
      expiresAt: hoursFromNow(48),
    },
  ];

  for (const sos of EXTRA_SOS) {
    await prisma.bloodSosRequest.upsert({
      where: { id: sos.id },
      update: { expiresAt: sos.expiresAt, isActive: true },
      create: sos,
    });
  }
  console.log(`✅ Upserted ${EXTRA_SOS.length} additional active BloodSosRequest records.`);

  const totals = await prisma.$queryRawUnsafe(`
    SELECT
      (SELECT count(*)::int FROM medical_facilities) AS med_facilities,
      (SELECT count(*)::int FROM medical_doctors) AS med_doctors,
      (SELECT count(*)::int FROM doctor_schedule_rules) AS med_rules,
      (SELECT count(*)::int FROM diagnostic_test_catalogs) AS med_tests,
      (SELECT count(*)::int FROM clinic_appointments) AS med_appts,
      (SELECT count(*)::int FROM med_service_orders) AS med_orders,
      (SELECT count(*)::int FROM patient_members) AS patient_members,
      (SELECT count(*)::int FROM blood_sos_requests) AS blood_sos
  `);
  console.log('🎉 Updated Teritory Med DB Totals:', totals[0]);
}

main()
  .catch((err) => {
    console.error('❌ Expanded Teritory Med seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
