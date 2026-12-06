import 'package:flutter/material.dart';
import '../../../core/config/app_config.dart';

/// All 23 Kerala daily-wage trades matching Prisma `TradeCategory`.
enum KeralaTrade {
  plumber(
    apiValue: 'PLUMBER',
    englishName: 'Plumber',
    malayalamName: 'പ്ലംബർ',
    minWageInr: 700,
    maxWageInr: 1200,
    icon: Icons.plumbing_rounded,
  ),
  electrician(
    apiValue: 'ELECTRICIAN',
    englishName: 'Electrician',
    malayalamName: 'ഇലക്ട്രീഷ്യൻ',
    minWageInr: 750,
    maxWageInr: 1300,
    icon: Icons.electrical_services_rounded,
  ),
  painter(
    apiValue: 'PAINTER',
    englishName: 'Painter',
    malayalamName: 'പെയിന്റർ',
    minWageInr: 750,
    maxWageInr: 1100,
    icon: Icons.format_paint_rounded,
  ),
  carpenter(
    apiValue: 'CARPENTER',
    englishName: 'Carpenter',
    malayalamName: 'ആശാരി',
    minWageInr: 850,
    maxWageInr: 1400,
    icon: Icons.carpenter_rounded,
  ),
  mason(
    apiValue: 'MASON',
    englishName: 'Mason',
    malayalamName: 'മേസൺ',
    minWageInr: 900,
    maxWageInr: 1400,
    icon: Icons.foundation_rounded,
  ),
  tiler(
    apiValue: 'TILER',
    englishName: 'Tiler',
    malayalamName: 'ടൈൽ പണിക്കാരൻ',
    minWageInr: 900,
    maxWageInr: 1500,
    icon: Icons.grid_view_rounded,
  ),
  welder(
    apiValue: 'WELDER',
    englishName: 'Welder',
    malayalamName: 'വെൽഡർ',
    minWageInr: 850,
    maxWageInr: 1400,
    icon: Icons.hardware_rounded,
  ),
  acTech(
    apiValue: 'AC_TECH',
    englishName: 'AC Technician',
    malayalamName: 'എസി ടെക്നീഷ്യൻ',
    minWageInr: 800,
    maxWageInr: 1500,
    icon: Icons.ac_unit_rounded,
  ),
  gardener(
    apiValue: 'GARDENER',
    englishName: 'Gardener',
    malayalamName: 'തോട്ടക്കാരൻ',
    minWageInr: 600,
    maxWageInr: 950,
    icon: Icons.yard_rounded,
  ),
  cleaner(
    apiValue: 'CLEANER',
    englishName: 'Cleaner',
    malayalamName: 'ശുചീകരണ തൊഴിലാളി',
    minWageInr: 550,
    maxWageInr: 850,
    icon: Icons.cleaning_services_rounded,
  ),
  mechanic(
    apiValue: 'MECHANIC',
    englishName: 'Mechanic',
    malayalamName: 'മെക്കാനിക്',
    minWageInr: 750,
    maxWageInr: 1300,
    icon: Icons.build_rounded,
  ),
  cctvTech(
    apiValue: 'CCTV_TECH',
    englishName: 'CCTV Tech',
    malayalamName: 'സിസിടിവി ടെക്നീഷ്യൻ',
    minWageInr: 900,
    maxWageInr: 1600,
    icon: Icons.videocam_rounded,
  ),
  aluminium(
    apiValue: 'ALUMINIUM',
    englishName: 'Aluminium Fab',
    malayalamName: 'അലുമിനിയം ഫാബ്രിക്കേഷൻ',
    minWageInr: 850,
    maxWageInr: 1350,
    icon: Icons.window_rounded,
  ),
  wellBoring(
    apiValue: 'WELL_BORING',
    englishName: 'Well Boring',
    malayalamName: 'കിണർ പണിക്കാരൻ',
    minWageInr: 1000,
    maxWageInr: 1800,
    icon: Icons.water_drop_rounded,
  ),
  pestControl(
    apiValue: 'PEST_CONTROL',
    englishName: 'Pest Control',
    malayalamName: 'കീടനിയന്ത്രണം',
    minWageInr: 700,
    maxWageInr: 1200,
    icon: Icons.pest_control_rounded,
  ),
  septic(
    apiValue: 'SEPTIC',
    englishName: 'Septic Cleaning',
    malayalamName: 'സെപ്റ്റിക് ടാങ്ക് ക്ലീനർ',
    minWageInr: 900,
    maxWageInr: 1600,
    icon: Icons.water_damage_rounded,
  ),
  coconutClimber(
    apiValue: 'COCONUT_CLIMBER',
    englishName: 'Coconut Climber',
    malayalamName: 'തെങ്ങുകയറ്റക്കാരൻ',
    minWageInr: 800,
    maxWageInr: 1500,
    icon: Icons.park_rounded,
  ),
  agriculture(
    apiValue: 'AGRICULTURE',
    englishName: 'Agri Labor',
    malayalamName: 'കൃഷിപ്പണിക്കാരൻ',
    minWageInr: 650,
    maxWageInr: 1000,
    icon: Icons.agriculture_rounded,
  ),
  loader(
    apiValue: 'LOADER',
    englishName: 'Loader',
    malayalamName: 'ചുമട്ടുതൊഴിലാളി',
    minWageInr: 700,
    maxWageInr: 1200,
    icon: Icons.local_shipping_rounded,
  ),
  tailor(
    apiValue: 'TAILOR',
    englishName: 'Tailor',
    malayalamName: 'തയ്യൽക്കാരൻ',
    minWageInr: 600,
    maxWageInr: 1100,
    icon: Icons.content_cut_rounded,
  ),
  cook(
    apiValue: 'COOK',
    englishName: 'Cook',
    malayalamName: 'പാചകക്കാരൻ',
    minWageInr: 800,
    maxWageInr: 1500,
    icon: Icons.restaurant_rounded,
  ),
  eventSetup(
    apiValue: 'EVENT_SETUP',
    englishName: 'Event Setup',
    malayalamName: 'പന്തൽ & ഇവന്റ്',
    minWageInr: 700,
    maxWageInr: 1300,
    icon: Icons.celebration_rounded,
  ),
  generalHelper(
    apiValue: 'GENERAL_HELPER',
    englishName: 'General Helper',
    malayalamName: 'സഹായി',
    minWageInr: 600,
    maxWageInr: 900,
    icon: Icons.handyman_rounded,
  );

  final String apiValue;
  final String englishName;
  final String malayalamName;
  final int minWageInr;
  final int maxWageInr;
  final IconData icon;

  const KeralaTrade({
    required this.apiValue,
    required this.englishName,
    required this.malayalamName,
    required this.minWageInr,
    required this.maxWageInr,
    required this.icon,
  });

  String get wageRangeLabel => '₹$minWageInr – ₹$maxWageInr / day';

  String get bilingualLabel => '$englishName · $malayalamName';

  static KeralaTrade fromApi(String? raw) {
    final normalized = (raw ?? '').trim().toUpperCase();
    for (final trade in KeralaTrade.values) {
      if (trade.apiValue == normalized) return trade;
    }
    return KeralaTrade.generalHelper;
  }

  static KeralaTrade? tryParse(String? raw) {
    final normalized = (raw ?? '').trim().toUpperCase();
    for (final trade in KeralaTrade.values) {
      if (trade.apiValue == normalized) return trade;
    }
    return null;
  }
}

enum JobStatus {
  open('OPEN', 'Open'),
  assigned('ASSIGNED', 'Assigned'),
  completed('COMPLETED', 'Completed'),
  cancelled('CANCELLED', 'Cancelled');

  final String apiValue;
  final String label;

  const JobStatus(this.apiValue, this.label);

  static JobStatus fromApi(String? raw) {
    final normalized = (raw ?? '').trim().toUpperCase();
    for (final status in JobStatus.values) {
      if (status.apiValue == normalized) return status;
    }
    return JobStatus.open;
  }
}

enum BudgetType {
  daily('DAILY', 'Daily'),
  fixed('FIXED', 'Fixed'),
  discuss('DISCUSS', 'Discuss');

  final String apiValue;
  final String label;

  const BudgetType(this.apiValue, this.label);

  static BudgetType fromApi(String? raw) {
    final normalized = (raw ?? '').trim().toUpperCase();
    for (final type in BudgetType.values) {
      if (type.apiValue == normalized) return type;
    }
    return BudgetType.daily;
  }
}

enum ApplicationStatus {
  pending('PENDING', 'Pending'),
  accepted('ACCEPTED', 'Hired'),
  rejected('REJECTED', 'Not Selected');

  final String apiValue;
  final String label;

  const ApplicationStatus(this.apiValue, this.label);

  static ApplicationStatus fromApi(String? raw) {
    final normalized = (raw ?? '').trim().toUpperCase();
    for (final status in ApplicationStatus.values) {
      if (status.apiValue == normalized) return status;
    }
    return ApplicationStatus.pending;
  }
}

enum WorkerSort {
  nearest('nearest', 'Nearest'),
  highestRated('rating', 'Highest Rated'),
  lowestRate('lowest_rate', 'Lowest Rate'),
  mostJobs('jobs', 'Most Jobs');

  final String apiQuery;
  final String label;

  const WorkerSort(this.apiQuery, this.label);
}

class JobUserSummary {
  final String id;
  final String displayName;
  final String handle;
  final String avatarUrl;
  final String phone;

  const JobUserSummary({
    required this.id,
    required this.displayName,
    this.handle = '',
    this.avatarUrl = '',
    this.phone = '',
  });

  factory JobUserSummary.fromJson(Map<String, dynamic> json) {
    return JobUserSummary(
      id: json['id'] as String? ?? '',
      displayName: json['displayName'] as String? ?? 'Member',
      handle: json['handle'] as String? ?? '',
      avatarUrl: AppConfig.resolveMediaUrl(json['avatarUrl'] as String? ?? ''),
      phone: json['phone'] as String? ?? '',
    );
  }
}

class JobReviewModel {
  final String id;
  final String jobId;
  final String reviewerId;
  final String targetUserId;
  final int rating;
  final String comment;
  final DateTime createdAt;
  final JobUserSummary? reviewer;
  final JobUserSummary? targetUser;
  final String? jobTitle;
  final KeralaTrade? jobTrade;
  final String? jobLocality;

  const JobReviewModel({
    required this.id,
    required this.jobId,
    required this.reviewerId,
    required this.targetUserId,
    required this.rating,
    this.comment = '',
    required this.createdAt,
    this.reviewer,
    this.targetUser,
    this.jobTitle,
    this.jobTrade,
    this.jobLocality,
  });

  factory JobReviewModel.fromJson(Map<String, dynamic> json) {
    final jobMap = json['job'] as Map<String, dynamic>?;
    return JobReviewModel(
      id: json['id'] as String? ?? '',
      jobId: json['jobId'] as String? ?? '',
      reviewerId: json['reviewerId'] as String? ?? '',
      targetUserId: json['targetUserId'] as String? ?? '',
      rating: (json['rating'] as num?)?.toInt() ?? 5,
      comment: json['comment'] as String? ?? '',
      createdAt: _parseDate(json['createdAt']),
      reviewer: json['reviewer'] is Map<String, dynamic>
          ? JobUserSummary.fromJson(json['reviewer'] as Map<String, dynamic>)
          : null,
      targetUser: json['targetUser'] is Map<String, dynamic>
          ? JobUserSummary.fromJson(json['targetUser'] as Map<String, dynamic>)
          : null,
      jobTitle: jobMap?['title'] as String?,
      jobTrade: jobMap?['trade'] != null
          ? KeralaTrade.tryParse(jobMap!['trade'] as String?)
          : null,
      jobLocality: jobMap?['locality'] as String?,
    );
  }
}

class WorkerProfileModel {
  final String id;
  final String userId;
  final KeralaTrade trade;
  final double dailyRate;
  final int experience;
  final double serviceRadiusKm;
  final bool isAvailable;
  final String bio;
  final String locality;
  final bool isVerified;
  final double rating;
  final int jobsCompleted;
  final double lat;
  final double lng;
  final DateTime createdAt;
  final DateTime updatedAt;
  final double? distanceKm;
  final JobUserSummary? user;
  final List<JobReviewModel> reviews;

  const WorkerProfileModel({
    required this.id,
    required this.userId,
    required this.trade,
    required this.dailyRate,
    this.experience = 1,
    this.serviceRadiusKm = 15,
    this.isAvailable = true,
    this.bio = '',
    this.locality = '',
    this.isVerified = false,
    this.rating = 5.0,
    this.jobsCompleted = 0,
    required this.lat,
    required this.lng,
    required this.createdAt,
    required this.updatedAt,
    this.distanceKm,
    this.user,
    this.reviews = const [],
  });

  String get displayName => user?.displayName ?? 'Worker';
  String get phone => user?.phone ?? '';
  String get avatarUrl => user?.avatarUrl ?? '';

  factory WorkerProfileModel.fromJson(Map<String, dynamic> json) {
    final reviewsRaw = json['reviews'] as List<dynamic>? ?? const [];
    return WorkerProfileModel(
      id: json['id'] as String? ?? '',
      userId: json['userId'] as String? ?? '',
      trade: KeralaTrade.fromApi(json['trade'] as String?),
      dailyRate: (json['dailyRate'] as num?)?.toDouble() ?? 0.0,
      experience: (json['experience'] as num?)?.toInt() ?? 1,
      serviceRadiusKm: (json['serviceRadiusKm'] as num?)?.toDouble() ?? 15.0,
      isAvailable: json['isAvailable'] as bool? ?? true,
      bio: json['bio'] as String? ?? '',
      locality: json['locality'] as String? ?? '',
      isVerified: json['isVerified'] as bool? ?? false,
      rating: (json['rating'] as num?)?.toDouble() ?? 5.0,
      jobsCompleted: (json['jobsCompleted'] as num?)?.toInt() ?? 0,
      lat: (json['lat'] as num?)?.toDouble() ?? 0.0,
      lng: (json['lng'] as num?)?.toDouble() ?? 0.0,
      createdAt: _parseDate(json['createdAt']),
      updatedAt: _parseDate(json['updatedAt']),
      distanceKm: (json['distanceKm'] as num?)?.toDouble(),
      user: json['user'] is Map<String, dynamic>
          ? JobUserSummary.fromJson(json['user'] as Map<String, dynamic>)
          : null,
      reviews: reviewsRaw
          .whereType<Map<String, dynamic>>()
          .map(JobReviewModel.fromJson)
          .toList(),
    );
  }
}

class JobApplicationModel {
  final String id;
  final String jobId;
  final String workerId;
  final String message;
  final ApplicationStatus status;
  final DateTime createdAt;
  final JobUserSummary? worker;
  final WorkerProfileModel? workerProfile;
  final JobPostModel? job;

  const JobApplicationModel({
    required this.id,
    required this.jobId,
    required this.workerId,
    this.message = '',
    required this.status,
    required this.createdAt,
    this.worker,
    this.workerProfile,
    this.job,
  });

  factory JobApplicationModel.fromJson(Map<String, dynamic> json) {
    final workerMap = json['worker'] as Map<String, dynamic>?;
    WorkerProfileModel? parsedProfile;
    if (workerMap != null &&
        workerMap['workerProfile'] is Map<String, dynamic>) {
      final profileJson = Map<String, dynamic>.from(
        workerMap['workerProfile'] as Map<String, dynamic>,
      );
      profileJson['user'] ??= workerMap;
      parsedProfile = WorkerProfileModel.fromJson(profileJson);
    }

    return JobApplicationModel(
      id: json['id'] as String? ?? '',
      jobId: json['jobId'] as String? ?? '',
      workerId: json['workerId'] as String? ?? '',
      message: json['message'] as String? ?? '',
      status: ApplicationStatus.fromApi(json['status'] as String?),
      createdAt: _parseDate(json['createdAt']),
      worker: workerMap != null ? JobUserSummary.fromJson(workerMap) : null,
      workerProfile: parsedProfile,
      job: json['job'] is Map<String, dynamic>
          ? JobPostModel.fromJson(json['job'] as Map<String, dynamic>)
          : null,
    );
  }
}

class JobPostModel {
  final String id;
  final String posterId;
  final KeralaTrade trade;
  final String title;
  final String description;
  final String locality;
  final double lat;
  final double lng;
  final double? budget;
  final BudgetType budgetType;
  final DateTime neededDate;
  final List<String> photos;
  final JobStatus status;
  final String? assignedWorkerId;
  final DateTime createdAt;
  final DateTime updatedAt;
  final double? distanceKm;
  final int applicationsCount;
  final int reviewsCount;
  final bool hasApplied;
  final JobUserSummary? poster;
  final JobUserSummary? assignedWorker;
  final WorkerProfileModel? assignedWorkerProfile;
  final List<JobApplicationModel> applications;
  final List<JobReviewModel> reviews;

  const JobPostModel({
    required this.id,
    required this.posterId,
    required this.trade,
    this.title = '',
    required this.description,
    this.locality = '',
    required this.lat,
    required this.lng,
    this.budget,
    required this.budgetType,
    required this.neededDate,
    this.photos = const [],
    required this.status,
    this.assignedWorkerId,
    required this.createdAt,
    required this.updatedAt,
    this.distanceKm,
    this.applicationsCount = 0,
    this.reviewsCount = 0,
    this.hasApplied = false,
    this.poster,
    this.assignedWorker,
    this.assignedWorkerProfile,
    this.applications = const [],
    this.reviews = const [],
  });

  String get displayTitle =>
      title.trim().isNotEmpty ? title.trim() : '${trade.englishName} Needed';

  String get budgetLabel {
    if (budgetType == BudgetType.discuss || budget == null) {
      return 'Discuss Rate';
    }
    final amount = budget!.toStringAsFixed(0);
    return switch (budgetType) {
      BudgetType.daily => '₹$amount / day',
      BudgetType.fixed => '₹$amount fixed',
      BudgetType.discuss => 'Discuss Rate',
    };
  }

  factory JobPostModel.fromJson(Map<String, dynamic> json) {
    final photosRaw = json['photos'] as List<dynamic>? ?? const [];
    final appsRaw = json['applications'] as List<dynamic>? ?? const [];
    final reviewsRaw = json['reviews'] as List<dynamic>? ?? const [];
    final assignedWorkerMap = json['assignedWorker'] as Map<String, dynamic>?;

    WorkerProfileModel? assignedProfile;
    if (assignedWorkerMap != null &&
        assignedWorkerMap['workerProfile'] is Map<String, dynamic>) {
      final profileJson = Map<String, dynamic>.from(
        assignedWorkerMap['workerProfile'] as Map<String, dynamic>,
      );
      profileJson['user'] ??= assignedWorkerMap;
      assignedProfile = WorkerProfileModel.fromJson(profileJson);
    }

    final parsedApps = appsRaw
        .whereType<Map<String, dynamic>>()
        .map(JobApplicationModel.fromJson)
        .toList();

    return JobPostModel(
      id: json['id'] as String? ?? '',
      posterId: json['posterId'] as String? ?? '',
      trade: KeralaTrade.fromApi(json['trade'] as String?),
      title: json['title'] as String? ?? '',
      description: json['description'] as String? ?? '',
      locality: json['locality'] as String? ?? '',
      lat: (json['lat'] as num?)?.toDouble() ?? 0.0,
      lng: (json['lng'] as num?)?.toDouble() ?? 0.0,
      budget: (json['budget'] as num?)?.toDouble(),
      budgetType: BudgetType.fromApi(json['budgetType'] as String?),
      neededDate: _parseDate(json['neededDate']),
      photos: photosRaw
          .whereType<String>()
          .map(AppConfig.resolveMediaUrl)
          .where((u) => u.isNotEmpty)
          .toList(),
      status: JobStatus.fromApi(json['status'] as String?),
      assignedWorkerId: json['assignedWorkerId'] as String?,
      createdAt: _parseDate(json['createdAt']),
      updatedAt: _parseDate(json['updatedAt']),
      distanceKm: (json['distanceKm'] as num?)?.toDouble(),
      applicationsCount:
          (json['applicationsCount'] as num?)?.toInt() ?? parsedApps.length,
      reviewsCount:
          (json['reviewsCount'] as num?)?.toInt() ?? reviewsRaw.length,
      hasApplied: json['hasApplied'] as bool? ?? false,
      poster: json['poster'] is Map<String, dynamic>
          ? JobUserSummary.fromJson(json['poster'] as Map<String, dynamic>)
          : null,
      assignedWorker: assignedWorkerMap != null
          ? JobUserSummary.fromJson(assignedWorkerMap)
          : null,
      assignedWorkerProfile: assignedProfile,
      applications: parsedApps,
      reviews: reviewsRaw
          .whereType<Map<String, dynamic>>()
          .map(JobReviewModel.fromJson)
          .toList(),
    );
  }
}

class WorkerStats {
  final bool hasWorkerProfile;
  final bool isAvailable;
  final double? rating;
  final int jobsCompleted;
  final int totalApplications;
  final int pendingApplications;
  final int acceptedApplications;
  final int activeAssignedJobs;
  final int completedAssignedJobs;

  const WorkerStats({
    this.hasWorkerProfile = false,
    this.isAvailable = false,
    this.rating,
    this.jobsCompleted = 0,
    this.totalApplications = 0,
    this.pendingApplications = 0,
    this.acceptedApplications = 0,
    this.activeAssignedJobs = 0,
    this.completedAssignedJobs = 0,
  });

  factory WorkerStats.fromJson(Map<String, dynamic> json) {
    return WorkerStats(
      hasWorkerProfile: json['hasWorkerProfile'] as bool? ?? false,
      isAvailable: json['isAvailable'] as bool? ?? false,
      rating: (json['rating'] as num?)?.toDouble(),
      jobsCompleted: (json['jobsCompleted'] as num?)?.toInt() ?? 0,
      totalApplications: (json['totalApplications'] as num?)?.toInt() ?? 0,
      pendingApplications: (json['pendingApplications'] as num?)?.toInt() ?? 0,
      acceptedApplications:
          (json['acceptedApplications'] as num?)?.toInt() ?? 0,
      activeAssignedJobs: (json['activeAssignedJobs'] as num?)?.toInt() ?? 0,
      completedAssignedJobs:
          (json['completedAssignedJobs'] as num?)?.toInt() ?? 0,
    );
  }
}

class HirerStats {
  final int totalPosted;
  final int openJobs;
  final int assignedJobs;
  final int completedJobs;
  final int cancelledJobs;
  final int totalApplicationsReceived;

  const HirerStats({
    this.totalPosted = 0,
    this.openJobs = 0,
    this.assignedJobs = 0,
    this.completedJobs = 0,
    this.cancelledJobs = 0,
    this.totalApplicationsReceived = 0,
  });

  factory HirerStats.fromJson(Map<String, dynamic> json) {
    return HirerStats(
      totalPosted: (json['totalPosted'] as num?)?.toInt() ?? 0,
      openJobs: (json['openJobs'] as num?)?.toInt() ?? 0,
      assignedJobs: (json['assignedJobs'] as num?)?.toInt() ?? 0,
      completedJobs: (json['completedJobs'] as num?)?.toInt() ?? 0,
      cancelledJobs: (json['cancelledJobs'] as num?)?.toInt() ?? 0,
      totalApplicationsReceived:
          (json['totalApplicationsReceived'] as num?)?.toInt() ?? 0,
    );
  }
}

class MyJobsSnapshot {
  final List<JobPostModel> postedJobs;
  final List<JobApplicationModel> appliedJobs;
  final WorkerStats workerStats;
  final HirerStats hirerStats;

  const MyJobsSnapshot({
    this.postedJobs = const [],
    this.appliedJobs = const [],
    this.workerStats = const WorkerStats(),
    this.hirerStats = const HirerStats(),
  });

  double get totalSpentAsHirer {
    var sum = 0.0;
    for (final job in postedJobs) {
      if (job.status == JobStatus.completed) {
        sum += job.budget ?? job.assignedWorkerProfile?.dailyRate ?? 0.0;
      }
    }
    return sum;
  }

  double get estimatedEarningsAsWorker {
    var sum = 0.0;
    for (final app in appliedJobs) {
      if (app.status == ApplicationStatus.accepted &&
          app.job?.status == JobStatus.completed) {
        sum += app.job?.budget ?? 0.0;
      }
    }
    return sum;
  }

  factory MyJobsSnapshot.fromJson(Map<String, dynamic> json) {
    final postedRaw = json['postedJobs'] as List<dynamic>? ?? const [];
    final appliedRaw = json['appliedJobs'] as List<dynamic>? ?? const [];

    return MyJobsSnapshot(
      postedJobs: postedRaw
          .whereType<Map<String, dynamic>>()
          .map(JobPostModel.fromJson)
          .toList(),
      appliedJobs: appliedRaw
          .whereType<Map<String, dynamic>>()
          .map(JobApplicationModel.fromJson)
          .toList(),
      workerStats: json['workerStats'] is Map<String, dynamic>
          ? WorkerStats.fromJson(json['workerStats'] as Map<String, dynamic>)
          : const WorkerStats(),
      hirerStats: json['hirerStats'] is Map<String, dynamic>
          ? HirerStats.fromJson(json['hirerStats'] as Map<String, dynamic>)
          : const HirerStats(),
    );
  }
}

DateTime _parseDate(dynamic raw) {
  if (raw is String && raw.isNotEmpty) {
    return DateTime.tryParse(raw)?.toLocal() ?? DateTime.now();
  }
  return DateTime.now();
}
