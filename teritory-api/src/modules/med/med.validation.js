const ApiError = require('../../utils/ApiError');
const { getBoundingBox } = require('../../utils/geo');

const MED_FACILITY_TYPES = Object.freeze([
  'CLINIC',
  'POLYCLINIC',
  'DENTAL_CLINIC',
  'EYE_CARE',
  'AYUSH_CENTER',
  'DIAGNOSTIC_LAB',
  'SCAN_CENTER',
  'PHARMACY',
  'EMERGENCY_CENTER',
  'VETERINARY_CLINIC',
  'HOME_CARE_AGENCY',
  'MEDICAL_EQUIPMENT',
]);

const MED_SPECIALTIES = Object.freeze([
  'GENERAL_PHYSICIAN',
  'ENT',
  'DENTAL',
  'PEDIATRICS',
  'GYNECOLOGY',
  'DERMATOLOGY',
  'OPHTHALMOLOGY',
  'ORTHOPEDICS',
  'CARDIOLOGY',
  'DIABETOLOGY',
  'PULMONOLOGY',
  'GASTROENTEROLOGY',
  'NEUROLOGY',
  'PSYCHIATRY',
  'UROLOGY',
  'PHYSIOTHERAPY',
  'AYURVEDA',
  'HOMEOPATHY',
  'DIAGNOSTIC_LAB',
  'SCAN_IMAGING',
  'PHARMACY',
  'EMERGENCY_CARE',
  'HOME_CARE',
  'NUTRITION',
  'AUDIOLOGY',
  'VETERINARY',
]);

const MED_BOOKING_MODES = Object.freeze([
  'TIME_SLOT',
  'TOKEN_QUEUE',
  'BOTH',
]);

const MED_SESSION_PERIODS = Object.freeze([
  'MORNING',
  'AFTERNOON',
  'EVENING',
  'NIGHT',
]);

const MED_APPOINTMENT_STATUSES = Object.freeze([
  'PENDING',
  'CONFIRMED',
  'CHECKED_IN',
  'IN_CONSULTATION',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
  'RESCHEDULED',
]);

const ACTIVE_APPOINTMENT_STATUSES = Object.freeze([
  'PENDING',
  'CONFIRMED',
  'CHECKED_IN',
  'IN_CONSULTATION',
]);

const MED_ORDER_TYPES = Object.freeze([
  'LAB_TEST',
  'PHARMACY_RX',
  'EQUIPMENT_RENTAL',
  'HOME_CARE',
]);

const MED_ORDER_STATUSES = Object.freeze([
  'REQUESTED',
  'QUOTED',
  'CONFIRMED',
  'IN_PROGRESS',
  'READY_OR_COMPLETED',
  'CANCELLED',
]);

const BLOOD_GROUPS = Object.freeze([
  'A_POS',
  'A_NEG',
  'B_POS',
  'B_NEG',
  'AB_POS',
  'AB_NEG',
  'O_POS',
  'O_NEG',
]);

const BLOOD_COMPATIBLE_DONORS = Object.freeze({
  O_NEG: ['O_NEG'],
  O_POS: ['O_NEG', 'O_POS'],
  A_NEG: ['O_NEG', 'A_NEG'],
  A_POS: ['O_NEG', 'O_POS', 'A_NEG', 'A_POS'],
  B_NEG: ['O_NEG', 'B_NEG'],
  B_POS: ['O_NEG', 'O_POS', 'B_NEG', 'B_POS'],
  AB_NEG: ['O_NEG', 'A_NEG', 'B_NEG', 'AB_NEG'],
  AB_POS: ['O_NEG', 'O_POS', 'A_NEG', 'A_POS', 'B_NEG', 'B_POS', 'AB_NEG', 'AB_POS'],
});

const SYMPTOM_SPECIALTY_KEYWORDS = Object.freeze({
  'ear pain': ['ENT', 'AUDIOLOGY'],
  'sore throat': ['ENT', 'GENERAL_PHYSICIAN'],
  'tonsils': ['ENT'],
  'sinus': ['ENT'],
  'hearing': ['AUDIOLOGY', 'ENT'],
  'toothache': ['DENTAL'],
  'tooth pain': ['DENTAL'],
  'cavity': ['DENTAL'],
  'gum': ['DENTAL'],
  'dental': ['DENTAL'],
  'fever': ['GENERAL_PHYSICIAN', 'PEDIATRICS'],
  'cold': ['GENERAL_PHYSICIAN', 'ENT'],
  'flu': ['GENERAL_PHYSICIAN'],
  'viral': ['GENERAL_PHYSICIAN'],
  'skin': ['DERMATOLOGY'],
  'rash': ['DERMATOLOGY'],
  'acne': ['DERMATOLOGY'],
  'eczema': ['DERMATOLOGY'],
  'hair fall': ['DERMATOLOGY'],
  'blurry': ['OPHTHALMOLOGY'],
  'eye': ['OPHTHALMOLOGY'],
  'vision': ['OPHTHALMOLOGY'],
  'cataract': ['OPHTHALMOLOGY'],
  'knee': ['ORTHOPEDICS', 'PHYSIOTHERAPY'],
  'joint pain': ['ORTHOPEDICS', 'PHYSIOTHERAPY'],
  'back pain': ['ORTHOPEDICS', 'PHYSIOTHERAPY'],
  'fracture': ['ORTHOPEDICS'],
  'sprain': ['ORTHOPEDICS', 'PHYSIOTHERAPY'],
  'asthma': ['PULMONOLOGY', 'GENERAL_PHYSICIAN'],
  'cough': ['PULMONOLOGY', 'GENERAL_PHYSICIAN'],
  'breathing': ['PULMONOLOGY', 'EMERGENCY_CARE'],
  'diabetes': ['DIABETOLOGY', 'GENERAL_PHYSICIAN'],
  'sugar': ['DIABETOLOGY', 'DIAGNOSTIC_LAB'],
  'insulin': ['DIABETOLOGY'],
  'chest pain': ['CARDIOLOGY', 'EMERGENCY_CARE'],
  'heart': ['CARDIOLOGY'],
  'bp': ['CARDIOLOGY', 'GENERAL_PHYSICIAN'],
  'hypertension': ['CARDIOLOGY', 'GENERAL_PHYSICIAN'],
  'stomach': ['GASTROENTEROLOGY', 'GENERAL_PHYSICIAN'],
  'acidity': ['GASTROENTEROLOGY'],
  'gastric': ['GASTROENTEROLOGY'],
  'migraine': ['NEUROLOGY', 'GENERAL_PHYSICIAN'],
  'headache': ['NEUROLOGY', 'GENERAL_PHYSICIAN'],
  'vertigo': ['NEUROLOGY', 'ENT'],
  'anxiety': ['PSYCHIATRY'],
  'depression': ['PSYCHIATRY'],
  'sleep': ['PSYCHIATRY'],
  'child': ['PEDIATRICS'],
  'baby': ['PEDIATRICS'],
  'pediatric': ['PEDIATRICS'],
  'vaccination': ['PEDIATRICS'],
  'pregnancy': ['GYNECOLOGY'],
  'periods': ['GYNECOLOGY'],
  'pcos': ['GYNECOLOGY'],
  'urine': ['UROLOGY'],
  'kidney': ['UROLOGY'],
  'physio': ['PHYSIOTHERAPY'],
  'rehab': ['PHYSIOTHERAPY'],
  'ayurveda': ['AYURVEDA'],
  'panchakarma': ['AYURVEDA'],
  'homeopathy': ['HOMEOPATHY'],
  'blood test': ['DIAGNOSTIC_LAB'],
  'lab': ['DIAGNOSTIC_LAB'],
  'cbc': ['DIAGNOSTIC_LAB'],
  'thyroid': ['DIAGNOSTIC_LAB', 'DIABETOLOGY'],
  'x-ray': ['SCAN_IMAGING'],
  'xray': ['SCAN_IMAGING'],
  'mri': ['SCAN_IMAGING'],
  'ct scan': ['SCAN_IMAGING'],
  'ultrasound': ['SCAN_IMAGING'],
  'scan': ['SCAN_IMAGING'],
  'medicine': ['PHARMACY'],
  'pharmacy': ['PHARMACY'],
  'prescription': ['PHARMACY'],
  'rx': ['PHARMACY'],
  'emergency': ['EMERGENCY_CARE'],
  'accident': ['EMERGENCY_CARE'],
  'ambulance': ['EMERGENCY_CARE'],
  'nurse': ['HOME_CARE'],
  'home care': ['HOME_CARE'],
  'diet': ['NUTRITION'],
  'weight': ['NUTRITION', 'DIABETOLOGY'],
  'pet': ['VETERINARY'],
  'dog': ['VETERINARY'],
  'cat': ['VETERINARY'],
});

const SAFE_USER_SELECT = Object.freeze({
  id: true,
  displayName: true,
  handle: true,
  avatarUrl: true,
  phone: true,
});

const matchSpecialtiesFromQuery = (rawQuery) => {
  const q = String(rawQuery || '').trim().toLowerCase();
  if (!q) return [];

  const matched = new Set();
  for (const [keyword, specialties] of Object.entries(SYMPTOM_SPECIALTY_KEYWORDS)) {
    if (q.includes(keyword) || keyword.includes(q)) {
      for (const spec of specialties) {
        matched.add(spec);
      }
    }
  }

  for (const spec of MED_SPECIALTIES) {
    const readable = spec.toLowerCase().replace(/_/g, ' ');
    if (readable.includes(q) || q.includes(readable)) {
      matched.add(spec);
    }
  }

  return Array.from(matched);
};

const parseCoords = (rawLat, rawLng, { required = false } = {}) => {
  const hasLat = rawLat !== undefined && rawLat !== null && rawLat !== '';
  const hasLng = rawLng !== undefined && rawLng !== null && rawLng !== '';

  if (!hasLat && !hasLng) {
    if (required) {
      throw ApiError.badRequest('lat and lng are required');
    }
    return null;
  }

  if (hasLat !== hasLng) {
    throw ApiError.badRequest('Both lat and lng must be provided together');
  }

  const lat = Number(rawLat);
  const lng = Number(rawLng);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    throw ApiError.badRequest('Valid lat (-90..90) and lng (-180..180) are required');
  }

  return { lat, lng };
};

const parseGeoQuery = (query, defaultRadiusKm = 15) => {
  const coords = parseCoords(query.lat, query.lng, { required: false });
  if (!coords) {
    return {
      hasCoords: false,
      centerLat: null,
      centerLng: null,
      radiusKm: defaultRadiusKm,
      box: null,
    };
  }

  const rawRadius = Number(query.radiusKm);
  const radiusKm =
    Number.isFinite(rawRadius) && rawRadius > 0
      ? Math.min(rawRadius, 250)
      : defaultRadiusKm;

  return {
    hasCoords: true,
    centerLat: coords.lat,
    centerLng: coords.lng,
    radiusKm,
    box: getBoundingBox(coords.lat, coords.lng, radiusKm),
  };
};

const parseNumber = (
  value,
  fieldName,
  { required = false, min = -Infinity, max = Infinity, integer = false, defaultValue = undefined } = {},
) => {
  if (value === undefined || value === null || value === '') {
    if (required) {
      throw ApiError.badRequest(`${fieldName} is required`);
    }
    return defaultValue;
  }

  const num = Number(value);
  if (!Number.isFinite(num)) {
    throw ApiError.badRequest(`${fieldName} must be a valid number`);
  }
  if (integer && !Number.isInteger(num)) {
    throw ApiError.badRequest(`${fieldName} must be an integer`);
  }
  if (num < min || num > max) {
    throw ApiError.badRequest(`${fieldName} must be between ${min} and ${max}`);
  }
  return num;
};

const parseRequiredString = (value, fieldName, { minLength = 1, maxLength = 500 } = {}) => {
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw ApiError.badRequest(`${fieldName} is required`);
  }
  const trimmed = String(value).trim();
  if (trimmed.length < minLength) {
    throw ApiError.badRequest(`${fieldName} is required`);
  }
  if (trimmed.length > maxLength) {
    throw ApiError.badRequest(`${fieldName} must be at most ${maxLength} characters`);
  }
  return trimmed;
};

const parseOptionalString = (
  value,
  fieldName,
  { defaultValue = undefined, maxLength = 2000, allowNull = false } = {},
) => {
  if (value === undefined) return defaultValue;
  if (value === null) return allowNull ? null : defaultValue;
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw ApiError.badRequest(`${fieldName} must be a string`);
  }
  const trimmed = String(value).trim();
  if (trimmed.length > maxLength) {
    throw ApiError.badRequest(`${fieldName} must be at most ${maxLength} characters`);
  }
  return trimmed;
};

const parseBooleanFlag = (value, defaultValue = false) => {
  if (value === undefined || value === null || value === '') return defaultValue;
  if (typeof value === 'boolean') return value;
  const normalized = String(value).trim().toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
  if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
  throw ApiError.badRequest(`Invalid boolean value: ${value}`);
};

const parseEnum = (
  value,
  allowedList,
  fieldName,
  { required = true, defaultValue = undefined } = {},
) => {
  if (value === undefined || value === null || value === '') {
    if (required) {
      throw ApiError.badRequest(`${fieldName} is required`);
    }
    return defaultValue;
  }

  const allowedSet = allowedList instanceof Set ? allowedList : new Set(allowedList);
  const normalized = String(value).trim().toUpperCase();
  if (!allowedSet.has(normalized)) {
    throw ApiError.badRequest(
      `${fieldName} must be one of: ${Array.from(allowedSet).join(', ')}`,
    );
  }
  return normalized;
};

const parseTimeHHmm = (value, fieldName = 'time', { required = true } = {}) => {
  if (value === undefined || value === null || value === '') {
    if (required) {
      throw ApiError.badRequest(`${fieldName} is required (HH:mm)`);
    }
    return null;
  }
  const str = String(value).trim();
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(str);
  if (!match) {
    throw ApiError.badRequest(`${fieldName} must be in HH:mm 24-hour format`);
  }
  return `${match[1].padStart(2, '0')}:${match[2]}`;
};

const parseDateYYYYMMDD = (value, fieldName = 'date', { required = false } = {}) => {
  if (value === undefined || value === null || value === '') {
    if (required) {
      throw ApiError.badRequest(`${fieldName} is required (YYYY-MM-DD)`);
    }
    return null;
  }

  const str = String(value).trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (!match) {
    throw ApiError.badRequest(`${fieldName} must be in YYYY-MM-DD format`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    throw ApiError.badRequest(`${fieldName} is not a valid calendar date`);
  }
  return str;
};

const parseTransportMode = (value, defaultValue = '2W') => {
  if (value === undefined || value === null || value === '') return defaultValue;
  const normalized = String(value).trim().toUpperCase();
  if (['2W', 'TWO_WHEELER', 'BIKE', 'SCOOTER'].includes(normalized)) return '2W';
  if (['CAR', '4W', 'FOUR_WHEELER', 'AUTO'].includes(normalized)) return 'CAR';
  if (['WALK', 'FOOT', 'PEDESTRIAN'].includes(normalized)) return 'WALK';
  throw ApiError.badRequest('transport must be one of: 2W, CAR, WALK');
};

const parseStringArray = (value, fieldName, { defaultValue = [] } = {}) => {
  if (value === undefined || value === null) return defaultValue;
  if (!Array.isArray(value)) {
    throw ApiError.badRequest(`${fieldName} must be an array of strings`);
  }
  return value
    .map((item) => String(item || '').trim())
    .filter(Boolean);
};

const parseJsonArray = (value, fieldName, { defaultValue = [] } = {}) => {
  if (value === undefined || value === null) return defaultValue;
  if (!Array.isArray(value)) {
    throw ApiError.badRequest(`${fieldName} must be an array`);
  }
  return value;
};

const parseOptionalDate = (value, fieldName = 'date') => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw ApiError.badRequest(`Invalid ${fieldName}`);
  }
  return parsed;
};

const generateBookingCode = () => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `MED-${suffix}`;
};

const emitMedEvent = (req, room, eventName, payload) => {
  const io = req?.app?.get?.('io');
  if (io && room) {
    io.to(room).emit(eventName, payload);
  }
};

module.exports = {
  MED_FACILITY_TYPES,
  MED_SPECIALTIES,
  MED_BOOKING_MODES,
  MED_SESSION_PERIODS,
  MED_APPOINTMENT_STATUSES,
  ACTIVE_APPOINTMENT_STATUSES,
  MED_ORDER_TYPES,
  MED_ORDER_STATUSES,
  BLOOD_GROUPS,
  BLOOD_COMPATIBLE_DONORS,
  SYMPTOM_SPECIALTY_KEYWORDS,
  SAFE_USER_SELECT,
  matchSpecialtiesFromQuery,
  parseCoords,
  parseGeoQuery,
  parseNumber,
  parseRequiredString,
  parseOptionalString,
  parseBooleanFlag,
  parseEnum,
  parseTimeHHmm,
  parseDateYYYYMMDD,
  parseTransportMode,
  parseStringArray,
  parseJsonArray,
  parseOptionalDate,
  generateBookingCode,
  emitMedEvent,
};
