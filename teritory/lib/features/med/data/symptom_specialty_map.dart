import 'package:flutter/material.dart';

/// All 26 Teritory Med medical specialties matching Prisma `MedSpecialty`,
/// with bilingual English & Malayalam labels and local symptom matching.
enum MedSpecialty {
  generalPhysician(
    apiValue: 'GENERAL_PHYSICIAN',
    englishName: 'General Physician',
    malayalamName: 'ജനറൽ ഫിസിഷ്യൻ',
    shortLabel: 'General',
    icon: Icons.medical_services_rounded,
  ),
  ent(
    apiValue: 'ENT',
    englishName: 'ENT Specialist',
    malayalamName: 'ഇ.എൻ.ടി (ചെവി, മൂക്ക്, തൊണ്ട)',
    shortLabel: 'ENT',
    icon: Icons.hearing_rounded,
  ),
  dental(
    apiValue: 'DENTAL',
    englishName: 'Dental Care',
    malayalamName: 'ദന്തരോഗ വിഭാഗം',
    shortLabel: 'Dental',
    icon: Icons.sentiment_satisfied_alt_rounded,
  ),
  pediatrics(
    apiValue: 'PEDIATRICS',
    englishName: 'Pediatrics',
    malayalamName: 'ശിശുരോഗ വിഭാഗം',
    shortLabel: 'Pediatrics',
    icon: Icons.child_care_rounded,
  ),
  gynecology(
    apiValue: 'GYNECOLOGY',
    englishName: 'Gynecology & OB',
    malayalamName: 'സ്ത്രീരോഗ വിഭാഗം',
    shortLabel: 'Gynec',
    icon: Icons.pregnant_woman_rounded,
  ),
  dermatology(
    apiValue: 'DERMATOLOGY',
    englishName: 'Dermatology',
    malayalamName: 'ചർമ്മരോഗ വിഭാഗം',
    shortLabel: 'Skin',
    icon: Icons.face_retouching_natural_rounded,
  ),
  ophthalmology(
    apiValue: 'OPHTHALMOLOGY',
    englishName: 'Eye Care',
    malayalamName: 'നേത്രരോഗ വിഭാഗം',
    shortLabel: 'Eye',
    icon: Icons.visibility_rounded,
  ),
  orthopedics(
    apiValue: 'ORTHOPEDICS',
    englishName: 'Orthopedics',
    malayalamName: 'അസ്ഥിരോഗ വിഭാഗം',
    shortLabel: 'Ortho',
    icon: Icons.accessibility_new_rounded,
  ),
  cardiology(
    apiValue: 'CARDIOLOGY',
    englishName: 'Cardiology',
    malayalamName: 'ഹൃദ്രോഗ വിഭാഗം',
    shortLabel: 'Heart',
    icon: Icons.favorite_rounded,
  ),
  diabetology(
    apiValue: 'DIABETOLOGY',
    englishName: 'Diabetology',
    malayalamName: 'പ്രമേഹരോഗ വിഭാഗം',
    shortLabel: 'Diabetes',
    icon: Icons.monitor_heart_rounded,
  ),
  pulmonology(
    apiValue: 'PULMONOLOGY',
    englishName: 'Pulmonology',
    malayalamName: 'ശ്വാസകോശ വിഭാഗം',
    shortLabel: 'Lungs',
    icon: Icons.air_rounded,
  ),
  gastroenterology(
    apiValue: 'GASTROENTEROLOGY',
    englishName: 'Gastroenterology',
    malayalamName: 'ഉദരരോഗ വിഭാഗം',
    shortLabel: 'Gastro',
    icon: Icons.sick_rounded,
  ),
  neurology(
    apiValue: 'NEUROLOGY',
    englishName: 'Neurology',
    malayalamName: 'നാഡീരോഗ വിഭാഗം',
    shortLabel: 'Neuro',
    icon: Icons.psychology_alt_rounded,
  ),
  psychiatry(
    apiValue: 'PSYCHIATRY',
    englishName: 'Psychiatry & Mind',
    malayalamName: 'മാനസികാരോഗ്യ വിഭാഗം',
    shortLabel: 'Mind',
    icon: Icons.psychology_rounded,
  ),
  urology(
    apiValue: 'UROLOGY',
    englishName: 'Urology',
    malayalamName: 'മൂത്രാശയ വിഭാഗം',
    shortLabel: 'Urology',
    icon: Icons.water_drop_rounded,
  ),
  physiotherapy(
    apiValue: 'PHYSIOTHERAPY',
    englishName: 'Physiotherapy',
    malayalamName: 'ഫിസിയോതെറാപ്പി',
    shortLabel: 'Physio',
    icon: Icons.personal_injury_rounded,
  ),
  ayurveda(
    apiValue: 'AYURVEDA',
    englishName: 'Ayurveda',
    malayalamName: 'ആയുർവേദം',
    shortLabel: 'Ayurveda',
    icon: Icons.spa_rounded,
  ),
  homeopathy(
    apiValue: 'HOMEOPATHY',
    englishName: 'Homeopathy',
    malayalamName: 'ഹോമിയോപ്പതി',
    shortLabel: 'Homeo',
    icon: Icons.healing_rounded,
  ),
  diagnosticLab(
    apiValue: 'DIAGNOSTIC_LAB',
    englishName: 'Diagnostic Lab',
    malayalamName: 'ലാബ് & രക്തപരിശോധന',
    shortLabel: 'Lab',
    icon: Icons.biotech_rounded,
  ),
  scanImaging(
    apiValue: 'SCAN_IMAGING',
    englishName: 'Scan & Imaging',
    malayalamName: 'സ്കാനിംഗ് & എക്സ്-റേ',
    shortLabel: 'Scan',
    icon: Icons.document_scanner_rounded,
  ),
  pharmacy(
    apiValue: 'PHARMACY',
    englishName: 'Pharmacy',
    malayalamName: 'ഫാർമസി / മെഡിക്കൽ സ്റ്റോർ',
    shortLabel: 'Pharmacy',
    icon: Icons.local_pharmacy_rounded,
  ),
  emergencyCare(
    apiValue: 'EMERGENCY_CARE',
    englishName: 'Emergency & Trauma',
    malayalamName: 'അത്യാഹിത വിഭാഗം',
    shortLabel: 'Emergency',
    icon: Icons.emergency_rounded,
  ),
  homeCare(
    apiValue: 'HOME_CARE',
    englishName: 'Home Care & Nurse',
    malayalamName: 'ഹോം കെയർ & നഴ്സിംഗ്',
    shortLabel: 'Home Care',
    icon: Icons.elderly_rounded,
  ),
  nutrition(
    apiValue: 'NUTRITION',
    englishName: 'Nutrition & Diet',
    malayalamName: 'പോഷകാഹാര വിഭാഗം',
    shortLabel: 'Nutrition',
    icon: Icons.restaurant_menu_rounded,
  ),
  audiology(
    apiValue: 'AUDIOLOGY',
    englishName: 'Audiology & Hearing',
    malayalamName: 'കേൾവി & സ്പീച്ച് തെറാപ്പി',
    shortLabel: 'Audiology',
    icon: Icons.spatial_audio_rounded,
  ),
  veterinary(
    apiValue: 'VETERINARY',
    englishName: 'Veterinary',
    malayalamName: 'മൃഗാശുപത്രി',
    shortLabel: 'Vet',
    icon: Icons.pets_rounded,
  );

  final String apiValue;
  final String englishName;
  final String malayalamName;
  final String shortLabel;
  final IconData icon;

  const MedSpecialty({
    required this.apiValue,
    required this.englishName,
    required this.malayalamName,
    required this.shortLabel,
    required this.icon,
  });

  String get bilingualLabel => '$englishName · $malayalamName';

  static MedSpecialty fromApi(String? raw) {
    final normalized = (raw ?? '').trim().toUpperCase();
    for (final spec in MedSpecialty.values) {
      if (spec.apiValue == normalized) return spec;
    }
    return MedSpecialty.generalPhysician;
  }

  static MedSpecialty? tryParse(String? raw) {
    final normalized = (raw ?? '').trim().toUpperCase();
    for (final spec in MedSpecialty.values) {
      if (spec.apiValue == normalized) return spec;
    }
    return null;
  }
}

const Map<MedSpecialty, List<String>> _symptomKeywords = {
  MedSpecialty.generalPhysician: [
    'fever',
    'cold',
    'cough',
    'flu',
    'viral',
    'headache',
    'body pain',
    'weakness',
    'fatigue',
    'fatigue',
    'checkup',
    'general',
    'doctor',
    'clinic',
    'bp',
    'blood pressure',
    'infection',
    'chills',
    'dengue',
    'pani',
    'jaladosham',
    'chuma',
    'thalavedana',
    'പനി',
    'ജലദോഷം',
    'തലവേദന',
  ],
  MedSpecialty.ent: [
    'ear',
    'earache',
    'ear pain',
    'nose',
    'blocked nose',
    'sinus',
    'sinusitis',
    'throat',
    'sore throat',
    'tonsil',
    'tonsils',
    'snoring',
    'vertigo',
    'dizziness',
    'ent',
    'voice',
    'hoarse',
    'chevi',
    'mooku',
    'thonda',
    'ചെവി',
    'മൂക്ക്',
    'തൊണ്ട',
  ],
  MedSpecialty.dental: [
    'tooth',
    'teeth',
    'toothache',
    'dental',
    'dentist',
    'gum',
    'gums',
    'cavity',
    'filling',
    'root canal',
    'rct',
    'braces',
    'aligner',
    'wisdom tooth',
    'scaling',
    'palla',
    'pallu',
    'pallu vedana',
    'പല്ല്',
    'പല്ലുവേദന',
  ],
  MedSpecialty.pediatrics: [
    'child',
    'children',
    'baby',
    'infant',
    'newborn',
    'toddler',
    'kid',
    'kids',
    'pediatric',
    'paediatric',
    'vaccination',
    'vaccine',
    'immunization',
    'growth',
    'kutti',
    'kunj',
    'കുട്ടി',
    'വാക്സിൻ',
  ],
  MedSpecialty.gynecology: [
    'gynec',
    'gynecology',
    'gynaecology',
    'pregnant',
    'pregnancy',
    'period',
    'periods',
    'pcos',
    'pcod',
    'maternity',
    'obgyn',
    'women',
    'fertility',
    'menstrual',
    'scan ob',
    'ഗർഭകാലം',
    'സ്ത്രീരോഗം',
  ],
  MedSpecialty.dermatology: [
    'skin',
    'rash',
    'rashes',
    'acne',
    'pimple',
    'pimples',
    'itching',
    'itch',
    'allergy',
    'eczema',
    'psoriasis',
    'fungal',
    'ringworm',
    'hair',
    'hairfall',
    'hair fall',
    'dandruff',
    'nail',
    'derma',
    'chori',
    'mudikozhichil',
    'ചൊറി',
    'മുടികൊഴിച്ചിൽ',
    'ചർമ്മം',
  ],
  MedSpecialty.ophthalmology: [
    'eye',
    'eyes',
    'vision',
    'blurry',
    'glasses',
    'spectacles',
    'lens',
    'cataract',
    'lasik',
    'red eye',
    'conjunctivitis',
    'eye checkup',
    'ophthalm',
    'kannu',
    'കണ്ണ്',
    'കാഴ്ച',
  ],
  MedSpecialty.orthopedics: [
    'bone',
    'bones',
    'joint',
    'joints',
    'knee',
    'back pain',
    'neck pain',
    'shoulder',
    'spine',
    'disc',
    'fracture',
    'sprain',
    'arthritis',
    'ortho',
    'orthopedic',
    'ligament',
    'muttu vedana',
    'nadu vedana',
    'odivu',
    'മുട്ടുവേദന',
    'നടുവേദന',
    'ഒടിവ്',
  ],
  MedSpecialty.cardiology: [
    'heart',
    'cardiac',
    'cardio',
    'chest pain',
    'palpitation',
    'ecg',
    'echo',
    'angiogram',
    'cholesterol',
    'hypertension',
    'nenju vedana',
    'ഹൃദയം',
    'നെഞ്ചുവേദന',
  ],
  MedSpecialty.diabetology: [
    'sugar',
    'diabetes',
    'diabetic',
    'insulin',
    'hba1c',
    'glucose',
    'thyroid',
    'endocrinology',
    'endocrine',
    'prameham',
    'പ്രമേഹം',
    'ഷുഗർ',
  ],
  MedSpecialty.pulmonology: [
    'lung',
    'lungs',
    'asthma',
    'wheezing',
    'breathing',
    'breathless',
    'shortness of breath',
    'inhaler',
    'chest congestion',
    'bronchitis',
    'pneumonia',
    'copd',
    'sleep apnea',
    'shwasam',
    'ശ്വാസംമുട്ടൽ',
  ],
  MedSpecialty.gastroenterology: [
    'stomach',
    'stomach pain',
    'abdomen',
    'gas',
    'acidity',
    'gastritis',
    'ulcer',
    'reflux',
    'heartburn',
    'vomiting',
    'nausea',
    'diarrhea',
    'loose motion',
    'constipation',
    'liver',
    'jaundice',
    'gastro',
    'vayar',
    'vayar vedana',
    'വയറുവേദന',
    'ഗ്യാസ്',
  ],
  MedSpecialty.neurology: [
    'brain',
    'nerve',
    'nerves',
    'migraine',
    'seizure',
    'epilepsy',
    'stroke',
    'numbness',
    'tingling',
    'tremor',
    'parkinson',
    'memory',
    'neuro',
    'നാഡി',
    'മൈഗ്രേൻ',
  ],
  MedSpecialty.psychiatry: [
    'mental',
    'anxiety',
    'depression',
    'stress',
    'panic',
    'insomnia',
    'sleep',
    'counselling',
    'counseling',
    'therapy',
    'psychiatrist',
    'psychologist',
    'mood',
    'മാനസികം',
    'ഉറക്കമില്ലായ്മ',
  ],
  MedSpecialty.urology: [
    'urine',
    'urinary',
    'uti',
    'kidney',
    'kidney stone',
    'stone',
    'burning urination',
    'prostate',
    'bladder',
    'urology',
    'മൂത്രാശയം',
    'കിഡ്നി',
  ],
  MedSpecialty.physiotherapy: [
    'physio',
    'physiotherapy',
    'rehab',
    'rehabilitation',
    'sports injury',
    'muscle stiffness',
    'frozen shoulder',
    'paralysis',
    'posture',
    'exercise therapy',
    'ഫിസിയോതെറാപ്പി',
  ],
  MedSpecialty.ayurveda: [
    'ayurveda',
    'ayurvedic',
    'panchakarma',
    'kizhi',
    'abhyanga',
    'marma',
    'herbal',
    'vaidyar',
    'kashayam',
    'dhara',
    'shirodhara',
    'ആയുർവേദം',
    'കിഴി',
  ],
  MedSpecialty.homeopathy: [
    'homeo',
    'homeopathy',
    'homoeopathy',
    'globules',
    'ഹോമിയോ',
    'ഹോമിയോപ്പതി',
  ],
  MedSpecialty.diagnosticLab: [
    'blood test',
    'lab',
    'laboratory',
    'pathology',
    'cbc',
    'urine test',
    'lipid',
    'lft',
    'kft',
    'thyroid test',
    'tsh',
    'sugar test',
    'fasting',
    'home collection',
    'sample',
    'culture',
    'vitamin',
    'രക്തപരിശോധന',
    'ലാബ്',
  ],
  MedSpecialty.scanImaging: [
    'scan',
    'scanning',
    'x-ray',
    'xray',
    'x ray',
    'mri',
    'ct',
    'ct scan',
    'ultrasound',
    'usg',
    'sonography',
    'doppler',
    'mammogram',
    'radiology',
    'imaging',
    'സ്കാൻ',
    'എക്സ്റേ',
  ],
  MedSpecialty.pharmacy: [
    'pharmacy',
    'medical store',
    'chemist',
    'medicine',
    'medicines',
    'tablet',
    'tablets',
    'syrup',
    'prescription',
    'rx',
    'ointment',
    'drops',
    'മരുന്ന്',
    'ഫാർമസി',
    'മെഡിക്കൽ സ്റ്റോർ',
  ],
  MedSpecialty.emergencyCare: [
    'emergency',
    'urgent',
    'accident',
    'trauma',
    'bleeding',
    'burn',
    'burns',
    'snake bite',
    'poison',
    'ambulance',
    '24x7',
    '24/7',
    'casualty',
    'critical',
    'അത്യാഹിതം',
  ],
  MedSpecialty.homeCare: [
    'home care',
    'homecare',
    'home nurse',
    'nurse',
    'nursing',
    'caregiver',
    'bedridden',
    'elderly care',
    'dressing',
    'wound dressing',
    'catheter',
    'iv',
    'injection at home',
    'wheelchair',
    'oxygen',
    'cpap',
    'hospital bed',
    'ഹോം കെയർ',
    'നഴ്സ്',
  ],
  MedSpecialty.nutrition: [
    'diet',
    'dietician',
    'dietitian',
    'nutrition',
    'nutritionist',
    'weight loss',
    'weight gain',
    'obesity',
    'meal plan',
    'പോഷകാഹാരം',
    'ഡയറ്റ്',
  ],
  MedSpecialty.audiology: [
    'hearing',
    'hearing aid',
    'deaf',
    'tinnitus',
    'speech therapy',
    'speech delay',
    'audiometry',
    'audiologist',
    'കേൾവി',
  ],
  MedSpecialty.veterinary: [
    'vet',
    'veterinary',
    'pet',
    'pets',
    'dog',
    'cat',
    'puppy',
    'kitten',
    'cow',
    'goat',
    'animal',
    'rabies',
    'മൃഗാശുപത്രി',
    'നായ',
    'പൂച്ച',
  ],
};

/// Locally matches a symptom, Malayalam phrase, or clinical search query [q]
/// to ranked [MedSpecialty] suggestions for instant UI chips & filtering.
List<MedSpecialty> suggestSpecialtiesForQuery(String q) {
  final normalized = q.trim().toLowerCase();
  if (normalized.isEmpty) return const [];

  final tokens = normalized
      .split(RegExp(r'[\s,./+\-]+'))
      .where((t) => t.isNotEmpty)
      .toList();

  final scores = <MedSpecialty, int>{};

  for (final spec in MedSpecialty.values) {
    var score = 0;
    final en = spec.englishName.toLowerCase();
    final short = spec.shortLabel.toLowerCase();
    final ml = spec.malayalamName.toLowerCase();
    final api = spec.apiValue.toLowerCase().replaceAll('_', ' ');

    if (en == normalized || short == normalized || api == normalized) {
      score += 120;
    } else if (en.contains(normalized) ||
        short.contains(normalized) ||
        ml.contains(normalized) ||
        api.contains(normalized)) {
      score += 65;
    }

    final keywords = _symptomKeywords[spec] ?? const <String>[];
    for (final kw in keywords) {
      if (kw == normalized) {
        score += 100;
      } else if (normalized.contains(kw)) {
        score += kw.contains(' ') ? 55 : 40;
      } else if (kw.contains(normalized) && normalized.length >= 3) {
        score += 30;
      } else {
        for (final token in tokens) {
          if (token.length < 2) continue;
          if (kw == token) {
            score += 35;
          } else if (kw.startsWith(token) && token.length >= 3) {
            score += 18;
          } else if (token.length >= 3 && kw.contains(token)) {
            score += 12;
          }
        }
      }
    }

    if (score > 0) {
      scores[spec] = score;
    }
  }

  final sorted = scores.entries.toList()
    ..sort((a, b) {
      final cmp = b.value.compareTo(a.value);
      if (cmp != 0) return cmp;
      return a.key.index.compareTo(b.key.index);
    });

  return sorted.take(6).map((e) => e.key).toList();
}
