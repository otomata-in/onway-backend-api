// GENERATED CODE — DO NOT EDIT BY HAND.
// Source: packages/contracts/openapi.json
// Regenerate via: pnpm --filter @sellox/contracts codegen:dart

import 'package:freezed_annotation/freezed_annotation.dart';

enum AgentActionKind {
  @JsonValue('PUBLISH_LISTING')
  publishListing('PUBLISH_LISTING'),
  @JsonValue('UPDATE_LISTING')
  updateListing('UPDATE_LISTING'),
  @JsonValue('MARK_SOLD')
  markSold('MARK_SOLD'),
  @JsonValue('RENEW_LISTING')
  renewListing('RENEW_LISTING'),
  @JsonValue('SEND_OFFER')
  sendOffer('SEND_OFFER'),
  @JsonValue('ASK_QUESTION')
  askQuestion('ASK_QUESTION'),
  @JsonValue('SEND_MESSAGE')
  sendMessage('SEND_MESSAGE'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const AgentActionKind(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == AgentActionKind.unknown;

  String toJson() => wireValue;

  static AgentActionKind fromJson(Object? raw) => switch (raw) {
    'PUBLISH_LISTING' => AgentActionKind.publishListing,
    'UPDATE_LISTING' => AgentActionKind.updateListing,
    'MARK_SOLD' => AgentActionKind.markSold,
    'RENEW_LISTING' => AgentActionKind.renewListing,
    'SEND_OFFER' => AgentActionKind.sendOffer,
    'ASK_QUESTION' => AgentActionKind.askQuestion,
    'SEND_MESSAGE' => AgentActionKind.sendMessage,
    _ => AgentActionKind.unknown,
  };
}

enum AgentActionStatus {
  @JsonValue('PENDING')
  pending('PENDING'),
  @JsonValue('APPROVED')
  approved('APPROVED'),
  @JsonValue('REJECTED')
  rejected('REJECTED'),
  @JsonValue('EXECUTING')
  executing('EXECUTING'),
  @JsonValue('EXECUTED')
  executed('EXECUTED'),
  @JsonValue('FAILED')
  failed('FAILED'),
  @JsonValue('EXPIRED')
  expired('EXPIRED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const AgentActionStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == AgentActionStatus.unknown;

  String toJson() => wireValue;

  static AgentActionStatus fromJson(Object? raw) => switch (raw) {
    'PENDING' => AgentActionStatus.pending,
    'APPROVED' => AgentActionStatus.approved,
    'REJECTED' => AgentActionStatus.rejected,
    'EXECUTING' => AgentActionStatus.executing,
    'EXECUTED' => AgentActionStatus.executed,
    'FAILED' => AgentActionStatus.failed,
    'EXPIRED' => AgentActionStatus.expired,
    _ => AgentActionStatus.unknown,
  };
}

enum AiChatDoneEventDataFinishReason {
  @JsonValue('stop')
  stop('stop'),
  @JsonValue('length')
  length('length'),
  @JsonValue('tool_wait')
  toolWait('tool_wait'),
  @JsonValue('cancelled')
  cancelled('cancelled'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const AiChatDoneEventDataFinishReason(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == AiChatDoneEventDataFinishReason.unknown;

  String toJson() => wireValue;

  static AiChatDoneEventDataFinishReason fromJson(Object? raw) => switch (raw) {
    'stop' => AiChatDoneEventDataFinishReason.stop,
    'length' => AiChatDoneEventDataFinishReason.length,
    'tool_wait' => AiChatDoneEventDataFinishReason.toolWait,
    'cancelled' => AiChatDoneEventDataFinishReason.cancelled,
    _ => AiChatDoneEventDataFinishReason.unknown,
  };
}

enum AiChatDoneEventEvent {
  @JsonValue('done')
  done('done'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const AiChatDoneEventEvent(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == AiChatDoneEventEvent.unknown;

  String toJson() => wireValue;

  static AiChatDoneEventEvent fromJson(Object? raw) => switch (raw) {
    'done' => AiChatDoneEventEvent.done,
    _ => AiChatDoneEventEvent.unknown,
  };
}

enum AiChatErrorEventEvent {
  @JsonValue('error')
  error('error'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const AiChatErrorEventEvent(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == AiChatErrorEventEvent.unknown;

  String toJson() => wireValue;

  static AiChatErrorEventEvent fromJson(Object? raw) => switch (raw) {
    'error' => AiChatErrorEventEvent.error,
    _ => AiChatErrorEventEvent.unknown,
  };
}

enum AiChatHitlConfirmEventEvent {
  @JsonValue('hitl_confirm')
  hitlConfirm('hitl_confirm'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const AiChatHitlConfirmEventEvent(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == AiChatHitlConfirmEventEvent.unknown;

  String toJson() => wireValue;

  static AiChatHitlConfirmEventEvent fromJson(Object? raw) => switch (raw) {
    'hitl_confirm' => AiChatHitlConfirmEventEvent.hitlConfirm,
    _ => AiChatHitlConfirmEventEvent.unknown,
  };
}

enum AiChatListingCardsEventEvent {
  @JsonValue('listing_cards')
  listingCards('listing_cards'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const AiChatListingCardsEventEvent(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == AiChatListingCardsEventEvent.unknown;

  String toJson() => wireValue;

  static AiChatListingCardsEventEvent fromJson(Object? raw) => switch (raw) {
    'listing_cards' => AiChatListingCardsEventEvent.listingCards,
    _ => AiChatListingCardsEventEvent.unknown,
  };
}

enum AiChatRole {
  @JsonValue('user')
  user('user'),
  @JsonValue('assistant')
  assistant('assistant'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const AiChatRole(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == AiChatRole.unknown;

  String toJson() => wireValue;

  static AiChatRole fromJson(Object? raw) => switch (raw) {
    'user' => AiChatRole.user,
    'assistant' => AiChatRole.assistant,
    _ => AiChatRole.unknown,
  };
}

enum AiChatTextDeltaEventEvent {
  @JsonValue('text_delta')
  textDelta('text_delta'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const AiChatTextDeltaEventEvent(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == AiChatTextDeltaEventEvent.unknown;

  String toJson() => wireValue;

  static AiChatTextDeltaEventEvent fromJson(Object? raw) => switch (raw) {
    'text_delta' => AiChatTextDeltaEventEvent.textDelta,
    _ => AiChatTextDeltaEventEvent.unknown,
  };
}

enum AiChatToolCallEventDataStatus {
  @JsonValue('STARTED')
  started('STARTED'),
  @JsonValue('SUCCEEDED')
  succeeded('SUCCEEDED'),
  @JsonValue('FAILED')
  failed('FAILED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const AiChatToolCallEventDataStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == AiChatToolCallEventDataStatus.unknown;

  String toJson() => wireValue;

  static AiChatToolCallEventDataStatus fromJson(Object? raw) => switch (raw) {
    'STARTED' => AiChatToolCallEventDataStatus.started,
    'SUCCEEDED' => AiChatToolCallEventDataStatus.succeeded,
    'FAILED' => AiChatToolCallEventDataStatus.failed,
    _ => AiChatToolCallEventDataStatus.unknown,
  };
}

enum AiChatToolCallEventEvent {
  @JsonValue('tool_call')
  toolCall('tool_call'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const AiChatToolCallEventEvent(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == AiChatToolCallEventEvent.unknown;

  String toJson() => wireValue;

  static AiChatToolCallEventEvent fromJson(Object? raw) => switch (raw) {
    'tool_call' => AiChatToolCallEventEvent.toolCall,
    _ => AiChatToolCallEventEvent.unknown,
  };
}

enum AiJobStatus {
  @JsonValue('QUEUED')
  queued('QUEUED'),
  @JsonValue('RUNNING')
  running('RUNNING'),
  @JsonValue('SUCCEEDED')
  succeeded('SUCCEEDED'),
  @JsonValue('FAILED')
  failed('FAILED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const AiJobStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == AiJobStatus.unknown;

  String toJson() => wireValue;

  static AiJobStatus fromJson(Object? raw) => switch (raw) {
    'QUEUED' => AiJobStatus.queued,
    'RUNNING' => AiJobStatus.running,
    'SUCCEEDED' => AiJobStatus.succeeded,
    'FAILED' => AiJobStatus.failed,
    _ => AiJobStatus.unknown,
  };
}

enum AiJobType {
  @JsonValue('LISTING_DRAFT')
  listingDraft('LISTING_DRAFT'),
  @JsonValue('NL_QUERY_PARSE')
  nlQueryParse('NL_QUERY_PARSE'),
  @JsonValue('IMAGE_EMBED')
  imageEmbed('IMAGE_EMBED'),
  @JsonValue('TEXT_EMBED')
  textEmbed('TEXT_EMBED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const AiJobType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == AiJobType.unknown;

  String toJson() => wireValue;

  static AiJobType fromJson(Object? raw) => switch (raw) {
    'LISTING_DRAFT' => AiJobType.listingDraft,
    'NL_QUERY_PARSE' => AiJobType.nlQueryParse,
    'IMAGE_EMBED' => AiJobType.imageEmbed,
    'TEXT_EMBED' => AiJobType.textEmbed,
    _ => AiJobType.unknown,
  };
}

enum AiQualityWarningSeverity {
  @JsonValue('INFO')
  info('INFO'),
  @JsonValue('WARNING')
  warning('WARNING'),
  @JsonValue('ERROR')
  error('ERROR'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const AiQualityWarningSeverity(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == AiQualityWarningSeverity.unknown;

  String toJson() => wireValue;

  static AiQualityWarningSeverity fromJson(Object? raw) => switch (raw) {
    'INFO' => AiQualityWarningSeverity.info,
    'WARNING' => AiQualityWarningSeverity.warning,
    'ERROR' => AiQualityWarningSeverity.error,
    _ => AiQualityWarningSeverity.unknown,
  };
}

enum AlertFrequency {
  @JsonValue('INSTANT')
  instant('INSTANT'),
  @JsonValue('DAILY')
  daily('DAILY'),
  @JsonValue('WEEKLY')
  weekly('WEEKLY'),
  @JsonValue('OFF')
  off('OFF'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const AlertFrequency(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == AlertFrequency.unknown;

  String toJson() => wireValue;

  static AlertFrequency fromJson(Object? raw) => switch (raw) {
    'INSTANT' => AlertFrequency.instant,
    'DAILY' => AlertFrequency.daily,
    'WEEKLY' => AlertFrequency.weekly,
    'OFF' => AlertFrequency.off,
    _ => AlertFrequency.unknown,
  };
}

enum AllowedUploadMime {
  @JsonValue('image/jpeg')
  imageJpeg('image/jpeg'),
  @JsonValue('image/png')
  imagePng('image/png'),
  @JsonValue('image/webp')
  imageWebp('image/webp'),
  @JsonValue('video/mp4')
  videoMp4('video/mp4'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const AllowedUploadMime(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == AllowedUploadMime.unknown;

  String toJson() => wireValue;

  static AllowedUploadMime fromJson(Object? raw) => switch (raw) {
    'image/jpeg' => AllowedUploadMime.imageJpeg,
    'image/png' => AllowedUploadMime.imagePng,
    'image/webp' => AllowedUploadMime.imageWebp,
    'video/mp4' => AllowedUploadMime.videoMp4,
    _ => AllowedUploadMime.unknown,
  };
}

enum ApiTokenKind {
  @JsonValue('PAT')
  pat('PAT'),
  @JsonValue('OAUTH_ACCESS')
  oauthAccess('OAUTH_ACCESS'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const ApiTokenKind(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == ApiTokenKind.unknown;

  String toJson() => wireValue;

  static ApiTokenKind fromJson(Object? raw) => switch (raw) {
    'PAT' => ApiTokenKind.pat,
    'OAUTH_ACCESS' => ApiTokenKind.oauthAccess,
    _ => ApiTokenKind.unknown,
  };
}

enum AppealStatus {
  @JsonValue('SUBMITTED')
  submitted('SUBMITTED'),
  @JsonValue('IN_REVIEW')
  inReview('IN_REVIEW'),
  @JsonValue('UPHELD')
  upheld('UPHELD'),
  @JsonValue('OVERTURNED')
  overturned('OVERTURNED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const AppealStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == AppealStatus.unknown;

  String toJson() => wireValue;

  static AppealStatus fromJson(Object? raw) => switch (raw) {
    'SUBMITTED' => AppealStatus.submitted,
    'IN_REVIEW' => AppealStatus.inReview,
    'UPHELD' => AppealStatus.upheld,
    'OVERTURNED' => AppealStatus.overturned,
    _ => AppealStatus.unknown,
  };
}

enum AppealableModerationActionType {
  @JsonValue('REJECT')
  reject('REJECT'),
  @JsonValue('REMOVE')
  remove('REMOVE'),
  @JsonValue('SUSPEND_USER')
  suspendUser('SUSPEND_USER'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const AppealableModerationActionType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == AppealableModerationActionType.unknown;

  String toJson() => wireValue;

  static AppealableModerationActionType fromJson(Object? raw) => switch (raw) {
    'REJECT' => AppealableModerationActionType.reject,
    'REMOVE' => AppealableModerationActionType.remove,
    'SUSPEND_USER' => AppealableModerationActionType.suspendUser,
    _ => AppealableModerationActionType.unknown,
  };
}

enum AuthProvider {
  @JsonValue('PHONE')
  phone('PHONE'),
  @JsonValue('GOOGLE')
  google('GOOGLE'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const AuthProvider(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == AuthProvider.unknown;

  String toJson() => wireValue;

  static AuthProvider fromJson(Object? raw) => switch (raw) {
    'PHONE' => AuthProvider.phone,
    'GOOGLE' => AuthProvider.google,
    _ => AuthProvider.unknown,
  };
}

enum BatchDraftCreatedItemDtoStatus {
  @JsonValue('DRAFT')
  draft('DRAFT'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const BatchDraftCreatedItemDtoStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == BatchDraftCreatedItemDtoStatus.unknown;

  String toJson() => wireValue;

  static BatchDraftCreatedItemDtoStatus fromJson(Object? raw) => switch (raw) {
    'DRAFT' => BatchDraftCreatedItemDtoStatus.draft,
    _ => BatchDraftCreatedItemDtoStatus.unknown,
  };
}

enum BatchDraftSource {
  @JsonValue('CSV_IMPORT')
  csvImport('CSV_IMPORT'),
  @JsonValue('MCP_BATCH')
  mcpBatch('MCP_BATCH'),
  @JsonValue('DEALER_API')
  dealerApi('DEALER_API'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const BatchDraftSource(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == BatchDraftSource.unknown;

  String toJson() => wireValue;

  static BatchDraftSource fromJson(Object? raw) => switch (raw) {
    'CSV_IMPORT' => BatchDraftSource.csvImport,
    'MCP_BATCH' => BatchDraftSource.mcpBatch,
    'DEALER_API' => BatchDraftSource.dealerApi,
    _ => BatchDraftSource.unknown,
  };
}

enum BoostCheckoutResponseCurrency {
  @JsonValue('INR')
  inr('INR'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const BoostCheckoutResponseCurrency(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == BoostCheckoutResponseCurrency.unknown;

  String toJson() => wireValue;

  static BoostCheckoutResponseCurrency fromJson(Object? raw) => switch (raw) {
    'INR' => BoostCheckoutResponseCurrency.inr,
    _ => BoostCheckoutResponseCurrency.unknown,
  };
}

enum BoostPlan {
  @JsonValue('BOOST_3D')
  boost3D('BOOST_3D'),
  @JsonValue('BOOST_7D')
  boost7D('BOOST_7D'),
  @JsonValue('TOP_7D')
  top7D('TOP_7D'),
  @JsonValue('REFERRAL_5D')
  referral5D('REFERRAL_5D'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const BoostPlan(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == BoostPlan.unknown;

  String toJson() => wireValue;

  static BoostPlan fromJson(Object? raw) => switch (raw) {
    'BOOST_3D' => BoostPlan.boost3D,
    'BOOST_7D' => BoostPlan.boost7D,
    'TOP_7D' => BoostPlan.top7D,
    'REFERRAL_5D' => BoostPlan.referral5D,
    _ => BoostPlan.unknown,
  };
}

enum BoostStatus {
  @JsonValue('PENDING_PAYMENT')
  pendingPayment('PENDING_PAYMENT'),
  @JsonValue('ACTIVE')
  active('ACTIVE'),
  @JsonValue('EXPIRED')
  expired('EXPIRED'),
  @JsonValue('CANCELLED')
  cancelled('CANCELLED'),
  @JsonValue('REFUNDED')
  refunded('REFUNDED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const BoostStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == BoostStatus.unknown;

  String toJson() => wireValue;

  static BoostStatus fromJson(Object? raw) => switch (raw) {
    'PENDING_PAYMENT' => BoostStatus.pendingPayment,
    'ACTIVE' => BoostStatus.active,
    'EXPIRED' => BoostStatus.expired,
    'CANCELLED' => BoostStatus.cancelled,
    'REFUNDED' => BoostStatus.refunded,
    _ => BoostStatus.unknown,
  };
}

enum CategoryFacetFilterType {
  @JsonValue('exact')
  exact('exact'),
  @JsonValue('multi_enum')
  multiEnum('multi_enum'),
  @JsonValue('range')
  range('range'),
  @JsonValue('boolean')
  boolean('boolean'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const CategoryFacetFilterType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == CategoryFacetFilterType.unknown;

  String toJson() => wireValue;

  static CategoryFacetFilterType fromJson(Object? raw) => switch (raw) {
    'exact' => CategoryFacetFilterType.exact,
    'multi_enum' => CategoryFacetFilterType.multiEnum,
    'range' => CategoryFacetFilterType.range,
    'boolean' => CategoryFacetFilterType.boolean,
    _ => CategoryFacetFilterType.unknown,
  };
}

enum CategoryFieldType {
  @JsonValue('enum')
  enumValue('enum'),
  @JsonValue('multi_enum')
  multiEnum('multi_enum'),
  @JsonValue('integer')
  integer('integer'),
  @JsonValue('number')
  number('number'),
  @JsonValue('boolean')
  boolean('boolean'),
  @JsonValue('text')
  text('text'),
  @JsonValue('string')
  string('string'),
  @JsonValue('date')
  date('date'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const CategoryFieldType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == CategoryFieldType.unknown;

  String toJson() => wireValue;

  static CategoryFieldType fromJson(Object? raw) => switch (raw) {
    'enum' => CategoryFieldType.enumValue,
    'multi_enum' => CategoryFieldType.multiEnum,
    'integer' => CategoryFieldType.integer,
    'number' => CategoryFieldType.number,
    'boolean' => CategoryFieldType.boolean,
    'text' => CategoryFieldType.text,
    'string' => CategoryFieldType.string,
    'date' => CategoryFieldType.date,
    _ => CategoryFieldType.unknown,
  };
}

enum CategoryFieldUiHintWidget {
  @JsonValue('text')
  text('text'),
  @JsonValue('number')
  number('number'),
  @JsonValue('chips')
  chips('chips'),
  @JsonValue('dropdown')
  dropdown('dropdown'),
  @JsonValue('toggle')
  toggle('toggle'),
  @JsonValue('date')
  date('date'),
  @JsonValue('slider')
  slider('slider'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const CategoryFieldUiHintWidget(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == CategoryFieldUiHintWidget.unknown;

  String toJson() => wireValue;

  static CategoryFieldUiHintWidget fromJson(Object? raw) => switch (raw) {
    'text' => CategoryFieldUiHintWidget.text,
    'number' => CategoryFieldUiHintWidget.number,
    'chips' => CategoryFieldUiHintWidget.chips,
    'dropdown' => CategoryFieldUiHintWidget.dropdown,
    'toggle' => CategoryFieldUiHintWidget.toggle,
    'date' => CategoryFieldUiHintWidget.date,
    'slider' => CategoryFieldUiHintWidget.slider,
    _ => CategoryFieldUiHintWidget.unknown,
  };
}

enum ConversationRoleFilter {
  @JsonValue('all')
  all('all'),
  @JsonValue('buyer')
  buyer('buyer'),
  @JsonValue('seller')
  seller('seller'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const ConversationRoleFilter(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == ConversationRoleFilter.unknown;

  String toJson() => wireValue;

  static ConversationRoleFilter fromJson(Object? raw) => switch (raw) {
    'all' => ConversationRoleFilter.all,
    'buyer' => ConversationRoleFilter.buyer,
    'seller' => ConversationRoleFilter.seller,
    _ => ConversationRoleFilter.unknown,
  };
}

enum ConversationStatus {
  @JsonValue('OPEN')
  open('OPEN'),
  @JsonValue('ARCHIVED')
  archived('ARCHIVED'),
  @JsonValue('BLOCKED')
  blocked('BLOCKED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const ConversationStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == ConversationStatus.unknown;

  String toJson() => wireValue;

  static ConversationStatus fromJson(Object? raw) => switch (raw) {
    'OPEN' => ConversationStatus.open,
    'ARCHIVED' => ConversationStatus.archived,
    'BLOCKED' => ConversationStatus.blocked,
    _ => ConversationStatus.unknown,
  };
}

enum DealReviewTag {
  @JsonValue('PUNCTUAL')
  punctual('PUNCTUAL'),
  @JsonValue('FAIR_PRICE')
  fairPrice('FAIR_PRICE'),
  @JsonValue('ITEM_AS_DESCRIBED')
  itemAsDescribed('ITEM_AS_DESCRIBED'),
  @JsonValue('RESPONSIVE')
  responsive('RESPONSIVE'),
  @JsonValue('POLITE')
  polite('POLITE'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const DealReviewTag(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == DealReviewTag.unknown;

  String toJson() => wireValue;

  static DealReviewTag fromJson(Object? raw) => switch (raw) {
    'PUNCTUAL' => DealReviewTag.punctual,
    'FAIR_PRICE' => DealReviewTag.fairPrice,
    'ITEM_AS_DESCRIBED' => DealReviewTag.itemAsDescribed,
    'RESPONSIVE' => DealReviewTag.responsive,
    'POLITE' => DealReviewTag.polite,
    _ => DealReviewTag.unknown,
  };
}

enum DealStage {
  @JsonValue('ENQUIRY')
  enquiry('ENQUIRY'),
  @JsonValue('NEGOTIATING')
  negotiating('NEGOTIATING'),
  @JsonValue('AGREED')
  agreed('AGREED'),
  @JsonValue('VISIT_SCHEDULED')
  visitScheduled('VISIT_SCHEDULED'),
  @JsonValue('COMPLETED')
  completed('COMPLETED'),
  @JsonValue('CANCELLED')
  cancelled('CANCELLED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const DealStage(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == DealStage.unknown;

  String toJson() => wireValue;

  static DealStage fromJson(Object? raw) => switch (raw) {
    'ENQUIRY' => DealStage.enquiry,
    'NEGOTIATING' => DealStage.negotiating,
    'AGREED' => DealStage.agreed,
    'VISIT_SCHEDULED' => DealStage.visitScheduled,
    'COMPLETED' => DealStage.completed,
    'CANCELLED' => DealStage.cancelled,
    _ => DealStage.unknown,
  };
}

enum DeleteMeBodyConfirmText {
  @JsonValue('DELETE')
  delete('DELETE'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const DeleteMeBodyConfirmText(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == DeleteMeBodyConfirmText.unknown;

  String toJson() => wireValue;

  static DeleteMeBodyConfirmText fromJson(Object? raw) => switch (raw) {
    'DELETE' => DeleteMeBodyConfirmText.delete,
    _ => DeleteMeBodyConfirmText.unknown,
  };
}

enum DevicePlatform {
  @JsonValue('ANDROID')
  android('ANDROID'),
  @JsonValue('IOS')
  ios('IOS'),
  @JsonValue('WEB')
  web('WEB'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const DevicePlatform(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == DevicePlatform.unknown;

  String toJson() => wireValue;

  static DevicePlatform fromJson(Object? raw) => switch (raw) {
    'ANDROID' => DevicePlatform.android,
    'IOS' => DevicePlatform.ios,
    'WEB' => DevicePlatform.web,
    _ => DevicePlatform.unknown,
  };
}

enum ErrorCode {
  @JsonValue('VALIDATION_ERROR')
  validationError('VALIDATION_ERROR'),
  @JsonValue('UNAUTHORIZED')
  unauthorized('UNAUTHORIZED'),
  @JsonValue('TOKEN_EXPIRED')
  tokenExpired('TOKEN_EXPIRED'),
  @JsonValue('FORBIDDEN')
  forbidden('FORBIDDEN'),
  @JsonValue('INSUFFICIENT_SCOPE')
  insufficientScope('INSUFFICIENT_SCOPE'),
  @JsonValue('NOT_FOUND')
  notFound('NOT_FOUND'),
  @JsonValue('CONFLICT')
  conflict('CONFLICT'),
  @JsonValue('LISTING_NOT_EDITABLE')
  listingNotEditable('LISTING_NOT_EDITABLE'),
  @JsonValue('INVALID_STATE_TRANSITION')
  invalidStateTransition('INVALID_STATE_TRANSITION'),
  @JsonValue('OFFER_NOT_ALLOWED')
  offerNotAllowed('OFFER_NOT_ALLOWED'),
  @JsonValue('APPROVAL_REQUIRED')
  approvalRequired('APPROVAL_REQUIRED'),
  @JsonValue('PAYLOAD_TOO_LARGE')
  payloadTooLarge('PAYLOAD_TOO_LARGE'),
  @JsonValue('UNSUPPORTED_MEDIA_TYPE')
  unsupportedMediaType('UNSUPPORTED_MEDIA_TYPE'),
  @JsonValue('RATE_LIMITED')
  rateLimited('RATE_LIMITED'),
  @JsonValue('QUOTA_EXCEEDED')
  quotaExceeded('QUOTA_EXCEEDED'),
  @JsonValue('OTP_INVALID')
  otpInvalid('OTP_INVALID'),
  @JsonValue('OTP_EXPIRED')
  otpExpired('OTP_EXPIRED'),
  @JsonValue('OTP_TOO_MANY_ATTEMPTS')
  otpTooManyAttempts('OTP_TOO_MANY_ATTEMPTS'),
  @JsonValue('UPSTREAM_UNAVAILABLE')
  upstreamUnavailable('UPSTREAM_UNAVAILABLE'),
  @JsonValue('INTERNAL_ERROR')
  internalError('INTERNAL_ERROR'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const ErrorCode(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == ErrorCode.unknown;

  String toJson() => wireValue;

  static ErrorCode fromJson(Object? raw) => switch (raw) {
    'VALIDATION_ERROR' => ErrorCode.validationError,
    'UNAUTHORIZED' => ErrorCode.unauthorized,
    'TOKEN_EXPIRED' => ErrorCode.tokenExpired,
    'FORBIDDEN' => ErrorCode.forbidden,
    'INSUFFICIENT_SCOPE' => ErrorCode.insufficientScope,
    'NOT_FOUND' => ErrorCode.notFound,
    'CONFLICT' => ErrorCode.conflict,
    'LISTING_NOT_EDITABLE' => ErrorCode.listingNotEditable,
    'INVALID_STATE_TRANSITION' => ErrorCode.invalidStateTransition,
    'OFFER_NOT_ALLOWED' => ErrorCode.offerNotAllowed,
    'APPROVAL_REQUIRED' => ErrorCode.approvalRequired,
    'PAYLOAD_TOO_LARGE' => ErrorCode.payloadTooLarge,
    'UNSUPPORTED_MEDIA_TYPE' => ErrorCode.unsupportedMediaType,
    'RATE_LIMITED' => ErrorCode.rateLimited,
    'QUOTA_EXCEEDED' => ErrorCode.quotaExceeded,
    'OTP_INVALID' => ErrorCode.otpInvalid,
    'OTP_EXPIRED' => ErrorCode.otpExpired,
    'OTP_TOO_MANY_ATTEMPTS' => ErrorCode.otpTooManyAttempts,
    'UPSTREAM_UNAVAILABLE' => ErrorCode.upstreamUnavailable,
    'INTERNAL_ERROR' => ErrorCode.internalError,
    _ => ErrorCode.unknown,
  };
}

enum GeoPolygonType {
  @JsonValue('Polygon')
  polygon('Polygon'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const GeoPolygonType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == GeoPolygonType.unknown;

  String toJson() => wireValue;

  static GeoPolygonType fromJson(Object? raw) => switch (raw) {
    'Polygon' => GeoPolygonType.polygon,
    _ => GeoPolygonType.unknown,
  };
}

enum GovtIdDocumentType {
  @JsonValue('DIGILOCKER')
  digilocker('DIGILOCKER'),
  @JsonValue('DRIVING_LICENSE')
  drivingLicense('DRIVING_LICENSE'),
  @JsonValue('PASSPORT')
  passport('PASSPORT'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const GovtIdDocumentType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == GovtIdDocumentType.unknown;

  String toJson() => wireValue;

  static GovtIdDocumentType fromJson(Object? raw) => switch (raw) {
    'DIGILOCKER' => GovtIdDocumentType.digilocker,
    'DRIVING_LICENSE' => GovtIdDocumentType.drivingLicense,
    'PASSPORT' => GovtIdDocumentType.passport,
    _ => GovtIdDocumentType.unknown,
  };
}

enum GovtIdVerificationStatusDtoType {
  @JsonValue('GOVT_ID')
  govtId('GOVT_ID'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const GovtIdVerificationStatusDtoType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == GovtIdVerificationStatusDtoType.unknown;

  String toJson() => wireValue;

  static GovtIdVerificationStatusDtoType fromJson(Object? raw) => switch (raw) {
    'GOVT_ID' => GovtIdVerificationStatusDtoType.govtId,
    _ => GovtIdVerificationStatusDtoType.unknown,
  };
}

enum GrievanceCategory {
  @JsonValue('IT_RULES_TAKEDOWN')
  itRulesTakedown('IT_RULES_TAKEDOWN'),
  @JsonValue('NCII_CRITICAL')
  nciiCritical('NCII_CRITICAL'),
  @JsonValue('IMPERSONATION')
  impersonation('IMPERSONATION'),
  @JsonValue('PRIVACY_DPDP')
  privacyDpdp('PRIVACY_DPDP'),
  @JsonValue('MODERATION_DISPUTE')
  moderationDispute('MODERATION_DISPUTE'),
  @JsonValue('OTHER')
  other('OTHER'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const GrievanceCategory(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == GrievanceCategory.unknown;

  String toJson() => wireValue;

  static GrievanceCategory fromJson(Object? raw) => switch (raw) {
    'IT_RULES_TAKEDOWN' => GrievanceCategory.itRulesTakedown,
    'NCII_CRITICAL' => GrievanceCategory.nciiCritical,
    'IMPERSONATION' => GrievanceCategory.impersonation,
    'PRIVACY_DPDP' => GrievanceCategory.privacyDpdp,
    'MODERATION_DISPUTE' => GrievanceCategory.moderationDispute,
    'OTHER' => GrievanceCategory.other,
    _ => GrievanceCategory.unknown,
  };
}

enum GrievanceStatus {
  @JsonValue('OPEN')
  open('OPEN'),
  @JsonValue('ACKNOWLEDGED')
  acknowledged('ACKNOWLEDGED'),
  @JsonValue('IN_REVIEW')
  inReview('IN_REVIEW'),
  @JsonValue('RESOLVED')
  resolved('RESOLVED'),
  @JsonValue('REJECTED')
  rejected('REJECTED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const GrievanceStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == GrievanceStatus.unknown;

  String toJson() => wireValue;

  static GrievanceStatus fromJson(Object? raw) => switch (raw) {
    'OPEN' => GrievanceStatus.open,
    'ACKNOWLEDGED' => GrievanceStatus.acknowledged,
    'IN_REVIEW' => GrievanceStatus.inReview,
    'RESOLVED' => GrievanceStatus.resolved,
    'REJECTED' => GrievanceStatus.rejected,
    _ => GrievanceStatus.unknown,
  };
}

enum HealthStatusValue {
  @JsonValue('ok')
  ok('ok'),
  @JsonValue('degraded')
  degraded('degraded'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const HealthStatusValue(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == HealthStatusValue.unknown;

  String toJson() => wireValue;

  static HealthStatusValue fromJson(Object? raw) => switch (raw) {
    'ok' => HealthStatusValue.ok,
    'degraded' => HealthStatusValue.degraded,
    _ => HealthStatusValue.unknown,
  };
}

enum HeatmapMetric {
  @JsonValue('MEDIAN_PRICE')
  medianPrice('MEDIAN_PRICE'),
  @JsonValue('PRICE_PER_SQFT')
  pricePerSqft('PRICE_PER_SQFT'),
  @JsonValue('PRICE_PER_CENT')
  pricePerCent('PRICE_PER_CENT'),
  @JsonValue('LISTING_DENSITY')
  listingDensity('LISTING_DENSITY'),
  @JsonValue('DEMAND_INDEX')
  demandIndex('DEMAND_INDEX'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const HeatmapMetric(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == HeatmapMetric.unknown;

  String toJson() => wireValue;

  static HeatmapMetric fromJson(Object? raw) => switch (raw) {
    'MEDIAN_PRICE' => HeatmapMetric.medianPrice,
    'PRICE_PER_SQFT' => HeatmapMetric.pricePerSqft,
    'PRICE_PER_CENT' => HeatmapMetric.pricePerCent,
    'LISTING_DENSITY' => HeatmapMetric.listingDensity,
    'DEMAND_INDEX' => HeatmapMetric.demandIndex,
    _ => HeatmapMetric.unknown,
  };
}

enum IdempotencyStatus {
  @JsonValue('IN_PROGRESS')
  inProgress('IN_PROGRESS'),
  @JsonValue('COMPLETED')
  completed('COMPLETED'),
  @JsonValue('FAILED')
  failed('FAILED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const IdempotencyStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == IdempotencyStatus.unknown;

  String toJson() => wireValue;

  static IdempotencyStatus fromJson(Object? raw) => switch (raw) {
    'IN_PROGRESS' => IdempotencyStatus.inProgress,
    'COMPLETED' => IdempotencyStatus.completed,
    'FAILED' => IdempotencyStatus.failed,
    _ => IdempotencyStatus.unknown,
  };
}

enum InspectionPartnerType {
  @JsonValue('VEHICLE_INSPECTION')
  vehicleInspection('VEHICLE_INSPECTION'),
  @JsonValue('PROPERTY_LEGAL_CHECK')
  propertyLegalCheck('PROPERTY_LEGAL_CHECK'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const InspectionPartnerType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == InspectionPartnerType.unknown;

  String toJson() => wireValue;

  static InspectionPartnerType fromJson(Object? raw) => switch (raw) {
    'VEHICLE_INSPECTION' => InspectionPartnerType.vehicleInspection,
    'PROPERTY_LEGAL_CHECK' => InspectionPartnerType.propertyLegalCheck,
    _ => InspectionPartnerType.unknown,
  };
}

enum InspectionVerdict {
  @JsonValue('PASS')
  pass('PASS'),
  @JsonValue('PASS_WITH_ADVISORIES')
  passWithAdvisories('PASS_WITH_ADVISORIES'),
  @JsonValue('FAIL')
  fail('FAIL'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const InspectionVerdict(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == InspectionVerdict.unknown;

  String toJson() => wireValue;

  static InspectionVerdict fromJson(Object? raw) => switch (raw) {
    'PASS' => InspectionVerdict.pass,
    'PASS_WITH_ADVISORIES' => InspectionVerdict.passWithAdvisories,
    'FAIL' => InspectionVerdict.fail,
    _ => InspectionVerdict.unknown,
  };
}

enum ItemCondition {
  @JsonValue('NEW')
  newItem('NEW'),
  @JsonValue('LIKE_NEW')
  likeNew('LIKE_NEW'),
  @JsonValue('GOOD')
  good('GOOD'),
  @JsonValue('FAIR')
  fair('FAIR'),
  @JsonValue('FOR_PARTS')
  forParts('FOR_PARTS'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const ItemCondition(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == ItemCondition.unknown;

  String toJson() => wireValue;

  static ItemCondition fromJson(Object? raw) => switch (raw) {
    'NEW' => ItemCondition.newItem,
    'LIKE_NEW' => ItemCondition.likeNew,
    'GOOD' => ItemCondition.good,
    'FAIR' => ItemCondition.fair,
    'FOR_PARTS' => ItemCondition.forParts,
    _ => ItemCondition.unknown,
  };
}

enum Language {
  @JsonValue('en')
  en('en'),
  @JsonValue('ml')
  ml('ml'),
  @JsonValue('hi')
  hi('hi'),
  @JsonValue('bn')
  bn('bn'),
  @JsonValue('te')
  te('te'),
  @JsonValue('mr')
  mr('mr'),
  @JsonValue('ta')
  ta('ta'),
  @JsonValue('ur')
  ur('ur'),
  @JsonValue('gu')
  gu('gu'),
  @JsonValue('kn')
  kn('kn'),
  @JsonValue('or')
  or('or'),
  @JsonValue('pa')
  pa('pa'),
  @JsonValue('as')
  asValue('as'),
  @JsonValue('mai')
  mai('mai'),
  @JsonValue('sat')
  sat('sat'),
  @JsonValue('ks')
  ks('ks'),
  @JsonValue('ne')
  ne('ne'),
  @JsonValue('sd')
  sd('sd'),
  @JsonValue('kok')
  kok('kok'),
  @JsonValue('doi')
  doi('doi'),
  @JsonValue('mni')
  mni('mni'),
  @JsonValue('brx')
  brx('brx'),
  @JsonValue('sa')
  sa('sa'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const Language(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == Language.unknown;

  String toJson() => wireValue;

  static Language fromJson(Object? raw) => switch (raw) {
    'en' => Language.en,
    'ml' => Language.ml,
    'hi' => Language.hi,
    'bn' => Language.bn,
    'te' => Language.te,
    'mr' => Language.mr,
    'ta' => Language.ta,
    'ur' => Language.ur,
    'gu' => Language.gu,
    'kn' => Language.kn,
    'or' => Language.or,
    'pa' => Language.pa,
    'as' => Language.asValue,
    'mai' => Language.mai,
    'sat' => Language.sat,
    'ks' => Language.ks,
    'ne' => Language.ne,
    'sd' => Language.sd,
    'kok' => Language.kok,
    'doi' => Language.doi,
    'mni' => Language.mni,
    'brx' => Language.brx,
    'sa' => Language.sa,
    _ => Language.unknown,
  };
}

enum ListingInspectionStatusDtoBadgeLabel {
  @JsonValue('Inspected')
  inspected('Inspected'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const ListingInspectionStatusDtoBadgeLabel(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == ListingInspectionStatusDtoBadgeLabel.unknown;

  String toJson() => wireValue;

  static ListingInspectionStatusDtoBadgeLabel fromJson(Object? raw) => switch (raw) {
    'Inspected' => ListingInspectionStatusDtoBadgeLabel.inspected,
    _ => ListingInspectionStatusDtoBadgeLabel.unknown,
  };
}

enum ListingModerationAction {
  @JsonValue('APPROVE')
  approve('APPROVE'),
  @JsonValue('REJECT')
  reject('REJECT'),
  @JsonValue('REMOVE')
  remove('REMOVE'),
  @JsonValue('RESTORE')
  restore('RESTORE'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const ListingModerationAction(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == ListingModerationAction.unknown;

  String toJson() => wireValue;

  static ListingModerationAction fromJson(Object? raw) => switch (raw) {
    'APPROVE' => ListingModerationAction.approve,
    'REJECT' => ListingModerationAction.reject,
    'REMOVE' => ListingModerationAction.remove,
    'RESTORE' => ListingModerationAction.restore,
    _ => ListingModerationAction.unknown,
  };
}

enum ListingStatus {
  @JsonValue('DRAFT')
  draft('DRAFT'),
  @JsonValue('PENDING_REVIEW')
  pendingReview('PENDING_REVIEW'),
  @JsonValue('ACTIVE')
  active('ACTIVE'),
  @JsonValue('PAUSED')
  paused('PAUSED'),
  @JsonValue('RESERVED')
  reserved('RESERVED'),
  @JsonValue('SOLD')
  sold('SOLD'),
  @JsonValue('EXPIRED')
  expired('EXPIRED'),
  @JsonValue('REMOVED')
  removed('REMOVED'),
  @JsonValue('REJECTED')
  rejected('REJECTED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const ListingStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == ListingStatus.unknown;

  String toJson() => wireValue;

  static ListingStatus fromJson(Object? raw) => switch (raw) {
    'DRAFT' => ListingStatus.draft,
    'PENDING_REVIEW' => ListingStatus.pendingReview,
    'ACTIVE' => ListingStatus.active,
    'PAUSED' => ListingStatus.paused,
    'RESERVED' => ListingStatus.reserved,
    'SOLD' => ListingStatus.sold,
    'EXPIRED' => ListingStatus.expired,
    'REMOVED' => ListingStatus.removed,
    'REJECTED' => ListingStatus.rejected,
    _ => ListingStatus.unknown,
  };
}

enum ListingType {
  @JsonValue('SALE')
  sale('SALE'),
  @JsonValue('RENT')
  rent('RENT'),
  @JsonValue('GIVEAWAY')
  giveaway('GIVEAWAY'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const ListingType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == ListingType.unknown;

  String toJson() => wireValue;

  static ListingType fromJson(Object? raw) => switch (raw) {
    'SALE' => ListingType.sale,
    'RENT' => ListingType.rent,
    'GIVEAWAY' => ListingType.giveaway,
    _ => ListingType.unknown,
  };
}

enum LocationPrecision {
  @JsonValue('EXACT')
  exact('EXACT'),
  @JsonValue('APPROXIMATE')
  approximate('APPROXIMATE'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const LocationPrecision(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == LocationPrecision.unknown;

  String toJson() => wireValue;

  static LocationPrecision fromJson(Object? raw) => switch (raw) {
    'EXACT' => LocationPrecision.exact,
    'APPROXIMATE' => LocationPrecision.approximate,
    _ => LocationPrecision.unknown,
  };
}

enum MaskedCallStatus {
  @JsonValue('INITIATED')
  initiated('INITIATED'),
  @JsonValue('RINGING')
  ringing('RINGING'),
  @JsonValue('CONNECTED')
  connected('CONNECTED'),
  @JsonValue('ENDED')
  ended('ENDED'),
  @JsonValue('FAILED')
  failed('FAILED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const MaskedCallStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == MaskedCallStatus.unknown;

  String toJson() => wireValue;

  static MaskedCallStatus fromJson(Object? raw) => switch (raw) {
    'INITIATED' => MaskedCallStatus.initiated,
    'RINGING' => MaskedCallStatus.ringing,
    'CONNECTED' => MaskedCallStatus.connected,
    'ENDED' => MaskedCallStatus.ended,
    'FAILED' => MaskedCallStatus.failed,
    _ => MaskedCallStatus.unknown,
  };
}

enum McpAuditStatus {
  @JsonValue('OK')
  ok('OK'),
  @JsonValue('APPROVAL_REQUIRED')
  approvalRequired('APPROVAL_REQUIRED'),
  @JsonValue('ERROR')
  error('ERROR'),
  @JsonValue('QUOTA_EXCEEDED')
  quotaExceeded('QUOTA_EXCEEDED'),
  @JsonValue('RATE_LIMITED')
  rateLimited('RATE_LIMITED'),
  @JsonValue('FORBIDDEN')
  forbidden('FORBIDDEN'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const McpAuditStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == McpAuditStatus.unknown;

  String toJson() => wireValue;

  static McpAuditStatus fromJson(Object? raw) => switch (raw) {
    'OK' => McpAuditStatus.ok,
    'APPROVAL_REQUIRED' => McpAuditStatus.approvalRequired,
    'ERROR' => McpAuditStatus.error,
    'QUOTA_EXCEEDED' => McpAuditStatus.quotaExceeded,
    'RATE_LIMITED' => McpAuditStatus.rateLimited,
    'FORBIDDEN' => McpAuditStatus.forbidden,
    _ => McpAuditStatus.unknown,
  };
}

enum McpClientApprovalRule {
  @JsonValue('ALWAYS_ASK')
  alwaysAsk('ALWAYS_ASK'),
  @JsonValue('ALLOW_LOW_RISK')
  allowLowRisk('ALLOW_LOW_RISK'),
  @JsonValue('NEVER_ALLOW')
  neverAllow('NEVER_ALLOW'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const McpClientApprovalRule(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == McpClientApprovalRule.unknown;

  String toJson() => wireValue;

  static McpClientApprovalRule fromJson(Object? raw) => switch (raw) {
    'ALWAYS_ASK' => McpClientApprovalRule.alwaysAsk,
    'ALLOW_LOW_RISK' => McpClientApprovalRule.allowLowRisk,
    'NEVER_ALLOW' => McpClientApprovalRule.neverAllow,
    _ => McpClientApprovalRule.unknown,
  };
}

enum McpScope {
  @JsonValue('listings:read')
  listingsRead('listings:read'),
  @JsonValue('market:read')
  marketRead('market:read'),
  @JsonValue('account:read')
  accountRead('account:read'),
  @JsonValue('listings:write')
  listingsWrite('listings:write'),
  @JsonValue('alerts:write')
  alertsWrite('alerts:write'),
  @JsonValue('offers:write')
  offersWrite('offers:write'),
  @JsonValue('chats:read')
  chatsRead('chats:read'),
  @JsonValue('chats:write')
  chatsWrite('chats:write'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const McpScope(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == McpScope.unknown;

  String toJson() => wireValue;

  static McpScope fromJson(Object? raw) => switch (raw) {
    'listings:read' => McpScope.listingsRead,
    'market:read' => McpScope.marketRead,
    'account:read' => McpScope.accountRead,
    'listings:write' => McpScope.listingsWrite,
    'alerts:write' => McpScope.alertsWrite,
    'offers:write' => McpScope.offersWrite,
    'chats:read' => McpScope.chatsRead,
    'chats:write' => McpScope.chatsWrite,
    _ => McpScope.unknown,
  };
}

enum McpServerHealth {
  @JsonValue('ONLINE')
  online('ONLINE'),
  @JsonValue('DEGRADED')
  degraded('DEGRADED'),
  @JsonValue('OFFLINE')
  offline('OFFLINE'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const McpServerHealth(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == McpServerHealth.unknown;

  String toJson() => wireValue;

  static McpServerHealth fromJson(Object? raw) => switch (raw) {
    'ONLINE' => McpServerHealth.online,
    'DEGRADED' => McpServerHealth.degraded,
    'OFFLINE' => McpServerHealth.offline,
    _ => McpServerHealth.unknown,
  };
}

enum MediaKind {
  @JsonValue('IMAGE')
  image('IMAGE'),
  @JsonValue('VIDEO')
  video('VIDEO'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const MediaKind(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == MediaKind.unknown;

  String toJson() => wireValue;

  static MediaKind fromJson(Object? raw) => switch (raw) {
    'IMAGE' => MediaKind.image,
    'VIDEO' => MediaKind.video,
    _ => MediaKind.unknown,
  };
}

enum MediaPurpose {
  @JsonValue('LISTING')
  listing('LISTING'),
  @JsonValue('AVATAR')
  avatar('AVATAR'),
  @JsonValue('CHAT')
  chat('CHAT'),
  @JsonValue('SEARCH')
  search('SEARCH'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const MediaPurpose(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == MediaPurpose.unknown;

  String toJson() => wireValue;

  static MediaPurpose fromJson(Object? raw) => switch (raw) {
    'LISTING' => MediaPurpose.listing,
    'AVATAR' => MediaPurpose.avatar,
    'CHAT' => MediaPurpose.chat,
    'SEARCH' => MediaPurpose.search,
    _ => MediaPurpose.unknown,
  };
}

enum MediaStatus {
  @JsonValue('UPLOADING')
  uploading('UPLOADING'),
  @JsonValue('PROCESSING')
  processing('PROCESSING'),
  @JsonValue('READY')
  ready('READY'),
  @JsonValue('FAILED')
  failed('FAILED'),
  @JsonValue('REJECTED')
  rejected('REJECTED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const MediaStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == MediaStatus.unknown;

  String toJson() => wireValue;

  static MediaStatus fromJson(Object? raw) => switch (raw) {
    'UPLOADING' => MediaStatus.uploading,
    'PROCESSING' => MediaStatus.processing,
    'READY' => MediaStatus.ready,
    'FAILED' => MediaStatus.failed,
    'REJECTED' => MediaStatus.rejected,
    _ => MediaStatus.unknown,
  };
}

enum MediaType {
  @JsonValue('IMAGE')
  image('IMAGE'),
  @JsonValue('VIDEO')
  video('VIDEO'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const MediaType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == MediaType.unknown;

  String toJson() => wireValue;

  static MediaType fromJson(Object? raw) => switch (raw) {
    'IMAGE' => MediaType.image,
    'VIDEO' => MediaType.video,
    _ => MediaType.unknown,
  };
}

enum MessageKind {
  @JsonValue('TEXT')
  text('TEXT'),
  @JsonValue('IMAGE')
  image('IMAGE'),
  @JsonValue('OFFER')
  offer('OFFER'),
  @JsonValue('VISIT')
  visit('VISIT'),
  @JsonValue('SYSTEM')
  system('SYSTEM'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const MessageKind(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == MessageKind.unknown;

  String toJson() => wireValue;

  static MessageKind fromJson(Object? raw) => switch (raw) {
    'TEXT' => MessageKind.text,
    'IMAGE' => MessageKind.image,
    'OFFER' => MessageKind.offer,
    'VISIT' => MessageKind.visit,
    'SYSTEM' => MessageKind.system,
    _ => MessageKind.unknown,
  };
}

enum MessageType {
  @JsonValue('TEXT')
  text('TEXT'),
  @JsonValue('IMAGE')
  image('IMAGE'),
  @JsonValue('OFFER')
  offer('OFFER'),
  @JsonValue('VISIT')
  visit('VISIT'),
  @JsonValue('SYSTEM')
  system('SYSTEM'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const MessageType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == MessageType.unknown;

  String toJson() => wireValue;

  static MessageType fromJson(Object? raw) => switch (raw) {
    'TEXT' => MessageType.text,
    'IMAGE' => MessageType.image,
    'OFFER' => MessageType.offer,
    'VISIT' => MessageType.visit,
    'SYSTEM' => MessageType.system,
    _ => MessageType.unknown,
  };
}

enum ModeKey {
  @JsonValue('all')
  all('all'),
  @JsonValue('real_estate')
  realEstate('real_estate'),
  @JsonValue('motors')
  motors('motors'),
  @JsonValue('gadgets')
  gadgets('gadgets'),
  @JsonValue('appliances')
  appliances('appliances'),
  @JsonValue('furniture')
  furniture('furniture'),
  @JsonValue('fashion')
  fashion('fashion'),
  @JsonValue('hobbies')
  hobbies('hobbies'),
  @JsonValue('pets')
  pets('pets'),
  @JsonValue('commercial')
  commercial('commercial'),
  @JsonValue('free')
  free('free'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const ModeKey(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == ModeKey.unknown;

  String toJson() => wireValue;

  static ModeKey fromJson(Object? raw) => switch (raw) {
    'all' => ModeKey.all,
    'real_estate' => ModeKey.realEstate,
    'motors' => ModeKey.motors,
    'gadgets' => ModeKey.gadgets,
    'appliances' => ModeKey.appliances,
    'furniture' => ModeKey.furniture,
    'fashion' => ModeKey.fashion,
    'hobbies' => ModeKey.hobbies,
    'pets' => ModeKey.pets,
    'commercial' => ModeKey.commercial,
    'free' => ModeKey.free,
    _ => ModeKey.unknown,
  };
}

enum ModerationActionType {
  @JsonValue('APPROVE')
  approve('APPROVE'),
  @JsonValue('REJECT')
  reject('REJECT'),
  @JsonValue('REMOVE')
  remove('REMOVE'),
  @JsonValue('RESTORE')
  restore('RESTORE'),
  @JsonValue('WARN_USER')
  warnUser('WARN_USER'),
  @JsonValue('SUSPEND_USER')
  suspendUser('SUSPEND_USER'),
  @JsonValue('UNSUSPEND_USER')
  unsuspendUser('UNSUSPEND_USER'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const ModerationActionType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == ModerationActionType.unknown;

  String toJson() => wireValue;

  static ModerationActionType fromJson(Object? raw) => switch (raw) {
    'APPROVE' => ModerationActionType.approve,
    'REJECT' => ModerationActionType.reject,
    'REMOVE' => ModerationActionType.remove,
    'RESTORE' => ModerationActionType.restore,
    'WARN_USER' => ModerationActionType.warnUser,
    'SUSPEND_USER' => ModerationActionType.suspendUser,
    'UNSUSPEND_USER' => ModerationActionType.unsuspendUser,
    _ => ModerationActionType.unknown,
  };
}

enum ModerationAppealDecision {
  @JsonValue('APPROVE_OVERTURN')
  approveOverturn('APPROVE_OVERTURN'),
  @JsonValue('REJECT_UPHOLD')
  rejectUphold('REJECT_UPHOLD'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const ModerationAppealDecision(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == ModerationAppealDecision.unknown;

  String toJson() => wireValue;

  static ModerationAppealDecision fromJson(Object? raw) => switch (raw) {
    'APPROVE_OVERTURN' => ModerationAppealDecision.approveOverturn,
    'REJECT_UPHOLD' => ModerationAppealDecision.rejectUphold,
    _ => ModerationAppealDecision.unknown,
  };
}

enum ModerationQueueFilterKind {
  @JsonValue('ALL')
  all('ALL'),
  @JsonValue('REPORTED')
  reported('REPORTED'),
  @JsonValue('PENDING_REVIEW')
  pendingReview('PENDING_REVIEW'),
  @JsonValue('HIGH_RISK')
  highRisk('HIGH_RISK'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const ModerationQueueFilterKind(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == ModerationQueueFilterKind.unknown;

  String toJson() => wireValue;

  static ModerationQueueFilterKind fromJson(Object? raw) => switch (raw) {
    'ALL' => ModerationQueueFilterKind.all,
    'REPORTED' => ModerationQueueFilterKind.reported,
    'PENDING_REVIEW' => ModerationQueueFilterKind.pendingReview,
    'HIGH_RISK' => ModerationQueueFilterKind.highRisk,
    _ => ModerationQueueFilterKind.unknown,
  };
}

enum MvpCategoryKey {
  @JsonValue('real_estate.land')
  realEstateLand('real_estate.land'),
  @JsonValue('real_estate.house')
  realEstateHouse('real_estate.house'),
  @JsonValue('real_estate.apartment')
  realEstateApartment('real_estate.apartment'),
  @JsonValue('real_estate.villa')
  realEstateVilla('real_estate.villa'),
  @JsonValue('real_estate.commercial_space')
  realEstateCommercialSpace('real_estate.commercial_space'),
  @JsonValue('real_estate.pg_hostel')
  realEstatePgHostel('real_estate.pg_hostel'),
  @JsonValue('motors.car')
  motorsCar('motors.car'),
  @JsonValue('motors.bike')
  motorsBike('motors.bike'),
  @JsonValue('motors.scooter')
  motorsScooter('motors.scooter'),
  @JsonValue('motors.commercial_vehicle')
  motorsCommercialVehicle('motors.commercial_vehicle'),
  @JsonValue('motors.bicycle')
  motorsBicycle('motors.bicycle'),
  @JsonValue('motors.spare_parts')
  motorsSpareParts('motors.spare_parts'),
  @JsonValue('gadgets.mobile')
  gadgetsMobile('gadgets.mobile'),
  @JsonValue('gadgets.tablet')
  gadgetsTablet('gadgets.tablet'),
  @JsonValue('gadgets.laptop')
  gadgetsLaptop('gadgets.laptop'),
  @JsonValue('gadgets.camera')
  gadgetsCamera('gadgets.camera'),
  @JsonValue('gadgets.smartwatch')
  gadgetsSmartwatch('gadgets.smartwatch'),
  @JsonValue('gadgets.audio')
  gadgetsAudio('gadgets.audio'),
  @JsonValue('gadgets.gaming')
  gadgetsGaming('gadgets.gaming'),
  @JsonValue('gadgets.accessories')
  gadgetsAccessories('gadgets.accessories'),
  @JsonValue('appliances.refrigerator')
  appliancesRefrigerator('appliances.refrigerator'),
  @JsonValue('appliances.washing_machine')
  appliancesWashingMachine('appliances.washing_machine'),
  @JsonValue('appliances.air_conditioner')
  appliancesAirConditioner('appliances.air_conditioner'),
  @JsonValue('appliances.television')
  appliancesTelevision('appliances.television'),
  @JsonValue('appliances.microwave')
  appliancesMicrowave('appliances.microwave'),
  @JsonValue('appliances.water_purifier')
  appliancesWaterPurifier('appliances.water_purifier'),
  @JsonValue('appliances.kitchen')
  appliancesKitchen('appliances.kitchen'),
  @JsonValue('appliances.other')
  appliancesOther('appliances.other'),
  @JsonValue('furniture.sofa')
  furnitureSofa('furniture.sofa'),
  @JsonValue('furniture.bed')
  furnitureBed('furniture.bed'),
  @JsonValue('furniture.wardrobe')
  furnitureWardrobe('furniture.wardrobe'),
  @JsonValue('furniture.dining')
  furnitureDining('furniture.dining'),
  @JsonValue('furniture.table_chair')
  furnitureTableChair('furniture.table_chair'),
  @JsonValue('furniture.office')
  furnitureOffice('furniture.office'),
  @JsonValue('furniture.decor')
  furnitureDecor('furniture.decor'),
  @JsonValue('furniture.other')
  furnitureOther('furniture.other'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const MvpCategoryKey(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == MvpCategoryKey.unknown;

  String toJson() => wireValue;

  static MvpCategoryKey fromJson(Object? raw) => switch (raw) {
    'real_estate.land' => MvpCategoryKey.realEstateLand,
    'real_estate.house' => MvpCategoryKey.realEstateHouse,
    'real_estate.apartment' => MvpCategoryKey.realEstateApartment,
    'real_estate.villa' => MvpCategoryKey.realEstateVilla,
    'real_estate.commercial_space' => MvpCategoryKey.realEstateCommercialSpace,
    'real_estate.pg_hostel' => MvpCategoryKey.realEstatePgHostel,
    'motors.car' => MvpCategoryKey.motorsCar,
    'motors.bike' => MvpCategoryKey.motorsBike,
    'motors.scooter' => MvpCategoryKey.motorsScooter,
    'motors.commercial_vehicle' => MvpCategoryKey.motorsCommercialVehicle,
    'motors.bicycle' => MvpCategoryKey.motorsBicycle,
    'motors.spare_parts' => MvpCategoryKey.motorsSpareParts,
    'gadgets.mobile' => MvpCategoryKey.gadgetsMobile,
    'gadgets.tablet' => MvpCategoryKey.gadgetsTablet,
    'gadgets.laptop' => MvpCategoryKey.gadgetsLaptop,
    'gadgets.camera' => MvpCategoryKey.gadgetsCamera,
    'gadgets.smartwatch' => MvpCategoryKey.gadgetsSmartwatch,
    'gadgets.audio' => MvpCategoryKey.gadgetsAudio,
    'gadgets.gaming' => MvpCategoryKey.gadgetsGaming,
    'gadgets.accessories' => MvpCategoryKey.gadgetsAccessories,
    'appliances.refrigerator' => MvpCategoryKey.appliancesRefrigerator,
    'appliances.washing_machine' => MvpCategoryKey.appliancesWashingMachine,
    'appliances.air_conditioner' => MvpCategoryKey.appliancesAirConditioner,
    'appliances.television' => MvpCategoryKey.appliancesTelevision,
    'appliances.microwave' => MvpCategoryKey.appliancesMicrowave,
    'appliances.water_purifier' => MvpCategoryKey.appliancesWaterPurifier,
    'appliances.kitchen' => MvpCategoryKey.appliancesKitchen,
    'appliances.other' => MvpCategoryKey.appliancesOther,
    'furniture.sofa' => MvpCategoryKey.furnitureSofa,
    'furniture.bed' => MvpCategoryKey.furnitureBed,
    'furniture.wardrobe' => MvpCategoryKey.furnitureWardrobe,
    'furniture.dining' => MvpCategoryKey.furnitureDining,
    'furniture.table_chair' => MvpCategoryKey.furnitureTableChair,
    'furniture.office' => MvpCategoryKey.furnitureOffice,
    'furniture.decor' => MvpCategoryKey.furnitureDecor,
    'furniture.other' => MvpCategoryKey.furnitureOther,
    _ => MvpCategoryKey.unknown,
  };
}

enum MvpModeKey {
  @JsonValue('all')
  all('all'),
  @JsonValue('real_estate')
  realEstate('real_estate'),
  @JsonValue('motors')
  motors('motors'),
  @JsonValue('gadgets')
  gadgets('gadgets'),
  @JsonValue('appliances')
  appliances('appliances'),
  @JsonValue('furniture')
  furniture('furniture'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const MvpModeKey(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == MvpModeKey.unknown;

  String toJson() => wireValue;

  static MvpModeKey fromJson(Object? raw) => switch (raw) {
    'all' => MvpModeKey.all,
    'real_estate' => MvpModeKey.realEstate,
    'motors' => MvpModeKey.motors,
    'gadgets' => MvpModeKey.gadgets,
    'appliances' => MvpModeKey.appliances,
    'furniture' => MvpModeKey.furniture,
    _ => MvpModeKey.unknown,
  };
}

enum NlParserSource {
  @JsonValue('rules')
  rules('rules'),
  @JsonValue('rules_and_llm')
  rulesAndLlm('rules_and_llm'),
  @JsonValue('fallback_keyword')
  fallbackKeyword('fallback_keyword'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const NlParserSource(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == NlParserSource.unknown;

  String toJson() => wireValue;

  static NlParserSource fromJson(Object? raw) => switch (raw) {
    'rules' => NlParserSource.rules,
    'rules_and_llm' => NlParserSource.rulesAndLlm,
    'fallback_keyword' => NlParserSource.fallbackKeyword,
    _ => NlParserSource.unknown,
  };
}

enum NotificationType {
  @JsonValue('NEW_MATCH')
  newMatch('NEW_MATCH'),
  @JsonValue('PRICE_DROP')
  priceDrop('PRICE_DROP'),
  @JsonValue('NEW_MESSAGE')
  newMessage('NEW_MESSAGE'),
  @JsonValue('OFFER_RECEIVED')
  offerReceived('OFFER_RECEIVED'),
  @JsonValue('OFFER_UPDATED')
  offerUpdated('OFFER_UPDATED'),
  @JsonValue('VISIT_REQUESTED')
  visitRequested('VISIT_REQUESTED'),
  @JsonValue('VISIT_UPDATED')
  visitUpdated('VISIT_UPDATED'),
  @JsonValue('VISIT_REMINDER')
  visitReminder('VISIT_REMINDER'),
  @JsonValue('LISTING_EXPIRING')
  listingExpiring('LISTING_EXPIRING'),
  @JsonValue('LISTING_EXPIRED')
  listingExpired('LISTING_EXPIRED'),
  @JsonValue('LISTING_APPROVED')
  listingApproved('LISTING_APPROVED'),
  @JsonValue('LISTING_REJECTED')
  listingRejected('LISTING_REJECTED'),
  @JsonValue('LISTING_SOLD_WATCHED')
  listingSoldWatched('LISTING_SOLD_WATCHED'),
  @JsonValue('AGENT_ACTION_PENDING')
  agentActionPending('AGENT_ACTION_PENDING'),
  @JsonValue('AGENT_ACTION_RESULT')
  agentActionResult('AGENT_ACTION_RESULT'),
  @JsonValue('REVIEW_RECEIVED')
  reviewReceived('REVIEW_RECEIVED'),
  @JsonValue('SAFETY_ALERT')
  safetyAlert('SAFETY_ALERT'),
  @JsonValue('SYSTEM')
  system('SYSTEM'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const NotificationType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == NotificationType.unknown;

  String toJson() => wireValue;

  static NotificationType fromJson(Object? raw) => switch (raw) {
    'NEW_MATCH' => NotificationType.newMatch,
    'PRICE_DROP' => NotificationType.priceDrop,
    'NEW_MESSAGE' => NotificationType.newMessage,
    'OFFER_RECEIVED' => NotificationType.offerReceived,
    'OFFER_UPDATED' => NotificationType.offerUpdated,
    'VISIT_REQUESTED' => NotificationType.visitRequested,
    'VISIT_UPDATED' => NotificationType.visitUpdated,
    'VISIT_REMINDER' => NotificationType.visitReminder,
    'LISTING_EXPIRING' => NotificationType.listingExpiring,
    'LISTING_EXPIRED' => NotificationType.listingExpired,
    'LISTING_APPROVED' => NotificationType.listingApproved,
    'LISTING_REJECTED' => NotificationType.listingRejected,
    'LISTING_SOLD_WATCHED' => NotificationType.listingSoldWatched,
    'AGENT_ACTION_PENDING' => NotificationType.agentActionPending,
    'AGENT_ACTION_RESULT' => NotificationType.agentActionResult,
    'REVIEW_RECEIVED' => NotificationType.reviewReceived,
    'SAFETY_ALERT' => NotificationType.safetyAlert,
    'SYSTEM' => NotificationType.system,
    _ => NotificationType.unknown,
  };
}

enum OAuthAuthCodeTokenRequestGrantType {
  @JsonValue('authorization_code')
  authorizationCode('authorization_code'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const OAuthAuthCodeTokenRequestGrantType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == OAuthAuthCodeTokenRequestGrantType.unknown;

  String toJson() => wireValue;

  static OAuthAuthCodeTokenRequestGrantType fromJson(Object? raw) => switch (raw) {
    'authorization_code' => OAuthAuthCodeTokenRequestGrantType.authorizationCode,
    _ => OAuthAuthCodeTokenRequestGrantType.unknown,
  };
}

enum OAuthAuthorizeDecisionRequestCodeChallengeMethod {
  @JsonValue('S256')
  s256('S256'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const OAuthAuthorizeDecisionRequestCodeChallengeMethod(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == OAuthAuthorizeDecisionRequestCodeChallengeMethod.unknown;

  String toJson() => wireValue;

  static OAuthAuthorizeDecisionRequestCodeChallengeMethod fromJson(Object? raw) => switch (raw) {
    'S256' => OAuthAuthorizeDecisionRequestCodeChallengeMethod.s256,
    _ => OAuthAuthorizeDecisionRequestCodeChallengeMethod.unknown,
  };
}

enum OAuthAuthorizeRequestResponseType {
  @JsonValue('code')
  code('code'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const OAuthAuthorizeRequestResponseType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == OAuthAuthorizeRequestResponseType.unknown;

  String toJson() => wireValue;

  static OAuthAuthorizeRequestResponseType fromJson(Object? raw) => switch (raw) {
    'code' => OAuthAuthorizeRequestResponseType.code,
    _ => OAuthAuthorizeRequestResponseType.unknown,
  };
}

enum OAuthAuthorizeResponseError {
  @JsonValue('access_denied')
  accessDenied('access_denied'),
  @JsonValue('invalid_scope')
  invalidScope('invalid_scope'),
  @JsonValue('invalid_request')
  invalidRequest('invalid_request'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const OAuthAuthorizeResponseError(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == OAuthAuthorizeResponseError.unknown;

  String toJson() => wireValue;

  static OAuthAuthorizeResponseError fromJson(Object? raw) => switch (raw) {
    'access_denied' => OAuthAuthorizeResponseError.accessDenied,
    'invalid_scope' => OAuthAuthorizeResponseError.invalidScope,
    'invalid_request' => OAuthAuthorizeResponseError.invalidRequest,
    _ => OAuthAuthorizeResponseError.unknown,
  };
}

enum OAuthClientAuthMethod {
  @JsonValue('none')
  none('none'),
  @JsonValue('client_secret_post')
  clientSecretPost('client_secret_post'),
  @JsonValue('client_secret_basic')
  clientSecretBasic('client_secret_basic'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const OAuthClientAuthMethod(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == OAuthClientAuthMethod.unknown;

  String toJson() => wireValue;

  static OAuthClientAuthMethod fromJson(Object? raw) => switch (raw) {
    'none' => OAuthClientAuthMethod.none,
    'client_secret_post' => OAuthClientAuthMethod.clientSecretPost,
    'client_secret_basic' => OAuthClientAuthMethod.clientSecretBasic,
    _ => OAuthClientAuthMethod.unknown,
  };
}

enum OAuthGrantType {
  @JsonValue('authorization_code')
  authorizationCode('authorization_code'),
  @JsonValue('refresh_token')
  refreshToken('refresh_token'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const OAuthGrantType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == OAuthGrantType.unknown;

  String toJson() => wireValue;

  static OAuthGrantType fromJson(Object? raw) => switch (raw) {
    'authorization_code' => OAuthGrantType.authorizationCode,
    'refresh_token' => OAuthGrantType.refreshToken,
    _ => OAuthGrantType.unknown,
  };
}

enum OAuthRefreshTokenRequestGrantType {
  @JsonValue('refresh_token')
  refreshToken('refresh_token'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const OAuthRefreshTokenRequestGrantType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == OAuthRefreshTokenRequestGrantType.unknown;

  String toJson() => wireValue;

  static OAuthRefreshTokenRequestGrantType fromJson(Object? raw) => switch (raw) {
    'refresh_token' => OAuthRefreshTokenRequestGrantType.refreshToken,
    _ => OAuthRefreshTokenRequestGrantType.unknown,
  };
}

enum OAuthRevokeRequestTokenTypeHint {
  @JsonValue('access_token')
  accessToken('access_token'),
  @JsonValue('refresh_token')
  refreshToken('refresh_token'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const OAuthRevokeRequestTokenTypeHint(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == OAuthRevokeRequestTokenTypeHint.unknown;

  String toJson() => wireValue;

  static OAuthRevokeRequestTokenTypeHint fromJson(Object? raw) => switch (raw) {
    'access_token' => OAuthRevokeRequestTokenTypeHint.accessToken,
    'refresh_token' => OAuthRevokeRequestTokenTypeHint.refreshToken,
    _ => OAuthRevokeRequestTokenTypeHint.unknown,
  };
}

enum OAuthTokenResponseTokenType {
  @JsonValue('Bearer')
  bearer('Bearer'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const OAuthTokenResponseTokenType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == OAuthTokenResponseTokenType.unknown;

  String toJson() => wireValue;

  static OAuthTokenResponseTokenType fromJson(Object? raw) => switch (raw) {
    'Bearer' => OAuthTokenResponseTokenType.bearer,
    _ => OAuthTokenResponseTokenType.unknown,
  };
}

enum OfferStatus {
  @JsonValue('PENDING')
  pending('PENDING'),
  @JsonValue('COUNTERED')
  countered('COUNTERED'),
  @JsonValue('ACCEPTED')
  accepted('ACCEPTED'),
  @JsonValue('DECLINED')
  declined('DECLINED'),
  @JsonValue('WITHDRAWN')
  withdrawn('WITHDRAWN'),
  @JsonValue('EXPIRED')
  expired('EXPIRED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const OfferStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == OfferStatus.unknown;

  String toJson() => wireValue;

  static OfferStatus fromJson(Object? raw) => switch (raw) {
    'PENDING' => OfferStatus.pending,
    'COUNTERED' => OfferStatus.countered,
    'ACCEPTED' => OfferStatus.accepted,
    'DECLINED' => OfferStatus.declined,
    'WITHDRAWN' => OfferStatus.withdrawn,
    'EXPIRED' => OfferStatus.expired,
    _ => OfferStatus.unknown,
  };
}

enum OtpChallengeStatus {
  @JsonValue('ACTIVE')
  active('ACTIVE'),
  @JsonValue('CONSUMED')
  consumed('CONSUMED'),
  @JsonValue('LOCKED')
  locked('LOCKED'),
  @JsonValue('EXPIRED')
  expired('EXPIRED'),
  @JsonValue('SUPERSEDED')
  superseded('SUPERSEDED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const OtpChallengeStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == OtpChallengeStatus.unknown;

  String toJson() => wireValue;

  static OtpChallengeStatus fromJson(Object? raw) => switch (raw) {
    'ACTIVE' => OtpChallengeStatus.active,
    'CONSUMED' => OtpChallengeStatus.consumed,
    'LOCKED' => OtpChallengeStatus.locked,
    'EXPIRED' => OtpChallengeStatus.expired,
    'SUPERSEDED' => OtpChallengeStatus.superseded,
    _ => OtpChallengeStatus.unknown,
  };
}

enum OtpPurpose {
  @JsonValue('LOGIN')
  login('LOGIN'),
  @JsonValue('PHONE_CHANGE')
  phoneChange('PHONE_CHANGE'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const OtpPurpose(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == OtpPurpose.unknown;

  String toJson() => wireValue;

  static OtpPurpose fromJson(Object? raw) => switch (raw) {
    'LOGIN' => OtpPurpose.login,
    'PHONE_CHANGE' => OtpPurpose.phoneChange,
    _ => OtpPurpose.unknown,
  };
}

enum ParsedSearchChipKind {
  @JsonValue('mode')
  mode('mode'),
  @JsonValue('category')
  category('category'),
  @JsonValue('listing_type')
  listingType('listing_type'),
  @JsonValue('price')
  price('price'),
  @JsonValue('locality')
  locality('locality'),
  @JsonValue('condition')
  condition('condition'),
  @JsonValue('attribute')
  attribute('attribute'),
  @JsonValue('keyword')
  keyword('keyword'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const ParsedSearchChipKind(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == ParsedSearchChipKind.unknown;

  String toJson() => wireValue;

  static ParsedSearchChipKind fromJson(Object? raw) => switch (raw) {
    'mode' => ParsedSearchChipKind.mode,
    'category' => ParsedSearchChipKind.category,
    'listing_type' => ParsedSearchChipKind.listingType,
    'price' => ParsedSearchChipKind.price,
    'locality' => ParsedSearchChipKind.locality,
    'condition' => ParsedSearchChipKind.condition,
    'attribute' => ParsedSearchChipKind.attribute,
    'keyword' => ParsedSearchChipKind.keyword,
    _ => ParsedSearchChipKind.unknown,
  };
}

enum PartnerBookingStatus {
  @JsonValue('QUOTE_ISSUED')
  quoteIssued('QUOTE_ISSUED'),
  @JsonValue('BOOKING_REQUESTED')
  bookingRequested('BOOKING_REQUESTED'),
  @JsonValue('CONFIRMED')
  confirmed('CONFIRMED'),
  @JsonValue('ASSIGNED')
  assigned('ASSIGNED'),
  @JsonValue('IN_PROGRESS')
  inProgress('IN_PROGRESS'),
  @JsonValue('COMPLETED')
  completed('COMPLETED'),
  @JsonValue('CANCELLED')
  cancelled('CANCELLED'),
  @JsonValue('SLA_BREACHED')
  slaBreached('SLA_BREACHED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const PartnerBookingStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == PartnerBookingStatus.unknown;

  String toJson() => wireValue;

  static PartnerBookingStatus fromJson(Object? raw) => switch (raw) {
    'QUOTE_ISSUED' => PartnerBookingStatus.quoteIssued,
    'BOOKING_REQUESTED' => PartnerBookingStatus.bookingRequested,
    'CONFIRMED' => PartnerBookingStatus.confirmed,
    'ASSIGNED' => PartnerBookingStatus.assigned,
    'IN_PROGRESS' => PartnerBookingStatus.inProgress,
    'COMPLETED' => PartnerBookingStatus.completed,
    'CANCELLED' => PartnerBookingStatus.cancelled,
    'SLA_BREACHED' => PartnerBookingStatus.slaBreached,
    _ => PartnerBookingStatus.unknown,
  };
}

enum PartnerSlaStatus {
  @JsonValue('ON_TRACK')
  onTrack('ON_TRACK'),
  @JsonValue('AT_RISK')
  atRisk('AT_RISK'),
  @JsonValue('BREACHED')
  breached('BREACHED'),
  @JsonValue('MET')
  met('MET'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const PartnerSlaStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == PartnerSlaStatus.unknown;

  String toJson() => wireValue;

  static PartnerSlaStatus fromJson(Object? raw) => switch (raw) {
    'ON_TRACK' => PartnerSlaStatus.onTrack,
    'AT_RISK' => PartnerSlaStatus.atRisk,
    'BREACHED' => PartnerSlaStatus.breached,
    'MET' => PartnerSlaStatus.met,
    _ => PartnerSlaStatus.unknown,
  };
}

enum PartnerType {
  @JsonValue('MOVERS')
  movers('MOVERS'),
  @JsonValue('VEHICLE_INSPECTION')
  vehicleInspection('VEHICLE_INSPECTION'),
  @JsonValue('PROPERTY_LEGAL_CHECK')
  propertyLegalCheck('PROPERTY_LEGAL_CHECK'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const PartnerType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == PartnerType.unknown;

  String toJson() => wireValue;

  static PartnerType fromJson(Object? raw) => switch (raw) {
    'MOVERS' => PartnerType.movers,
    'VEHICLE_INSPECTION' => PartnerType.vehicleInspection,
    'PROPERTY_LEGAL_CHECK' => PartnerType.propertyLegalCheck,
    _ => PartnerType.unknown,
  };
}

enum PartnerWebhookEventType {
  @JsonValue('partner.booking.confirmed')
  partnerBookingConfirmed('partner.booking.confirmed'),
  @JsonValue('partner.agent.assigned')
  partnerAgentAssigned('partner.agent.assigned'),
  @JsonValue('partner.service.started')
  partnerServiceStarted('partner.service.started'),
  @JsonValue('partner.inspection.report_ready')
  partnerInspectionReportReady('partner.inspection.report_ready'),
  @JsonValue('partner.booking.completed')
  partnerBookingCompleted('partner.booking.completed'),
  @JsonValue('partner.booking.cancelled')
  partnerBookingCancelled('partner.booking.cancelled'),
  @JsonValue('partner.sla.breached')
  partnerSlaBreached('partner.sla.breached'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const PartnerWebhookEventType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == PartnerWebhookEventType.unknown;

  String toJson() => wireValue;

  static PartnerWebhookEventType fromJson(Object? raw) => switch (raw) {
    'partner.booking.confirmed' => PartnerWebhookEventType.partnerBookingConfirmed,
    'partner.agent.assigned' => PartnerWebhookEventType.partnerAgentAssigned,
    'partner.service.started' => PartnerWebhookEventType.partnerServiceStarted,
    'partner.inspection.report_ready' => PartnerWebhookEventType.partnerInspectionReportReady,
    'partner.booking.completed' => PartnerWebhookEventType.partnerBookingCompleted,
    'partner.booking.cancelled' => PartnerWebhookEventType.partnerBookingCancelled,
    'partner.sla.breached' => PartnerWebhookEventType.partnerSlaBreached,
    _ => PartnerWebhookEventType.unknown,
  };
}

enum PaymentProvider {
  @JsonValue('RAZORPAY')
  razorpay('RAZORPAY'),
  @JsonValue('STRIPE')
  stripe('STRIPE'),
  @JsonValue('MANUAL_TEST')
  manualTest('MANUAL_TEST'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const PaymentProvider(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == PaymentProvider.unknown;

  String toJson() => wireValue;

  static PaymentProvider fromJson(Object? raw) => switch (raw) {
    'RAZORPAY' => PaymentProvider.razorpay,
    'STRIPE' => PaymentProvider.stripe,
    'MANUAL_TEST' => PaymentProvider.manualTest,
    _ => PaymentProvider.unknown,
  };
}

enum PaymentStatus {
  @JsonValue('PENDING')
  pending('PENDING'),
  @JsonValue('PAID')
  paid('PAID'),
  @JsonValue('FAILED')
  failed('FAILED'),
  @JsonValue('REFUNDED')
  refunded('REFUNDED'),
  @JsonValue('EXPIRED')
  expired('EXPIRED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const PaymentStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == PaymentStatus.unknown;

  String toJson() => wireValue;

  static PaymentStatus fromJson(Object? raw) => switch (raw) {
    'PENDING' => PaymentStatus.pending,
    'PAID' => PaymentStatus.paid,
    'FAILED' => PaymentStatus.failed,
    'REFUNDED' => PaymentStatus.refunded,
    'EXPIRED' => PaymentStatus.expired,
    _ => PaymentStatus.unknown,
  };
}

enum PaymentWebhookEventType {
  @JsonValue('payment.authorized')
  paymentAuthorized('payment.authorized'),
  @JsonValue('payment.captured')
  paymentCaptured('payment.captured'),
  @JsonValue('payment.failed')
  paymentFailed('payment.failed'),
  @JsonValue('refund.processed')
  refundProcessed('refund.processed'),
  @JsonValue('order.paid')
  orderPaid('order.paid'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const PaymentWebhookEventType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == PaymentWebhookEventType.unknown;

  String toJson() => wireValue;

  static PaymentWebhookEventType fromJson(Object? raw) => switch (raw) {
    'payment.authorized' => PaymentWebhookEventType.paymentAuthorized,
    'payment.captured' => PaymentWebhookEventType.paymentCaptured,
    'payment.failed' => PaymentWebhookEventType.paymentFailed,
    'refund.processed' => PaymentWebhookEventType.refundProcessed,
    'order.paid' => PaymentWebhookEventType.orderPaid,
    _ => PaymentWebhookEventType.unknown,
  };
}

enum Phase1McpReadScope {
  @JsonValue('listings:read')
  listingsRead('listings:read'),
  @JsonValue('market:read')
  marketRead('market:read'),
  @JsonValue('account:read')
  accountRead('account:read'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const Phase1McpReadScope(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == Phase1McpReadScope.unknown;

  String toJson() => wireValue;

  static Phase1McpReadScope fromJson(Object? raw) => switch (raw) {
    'listings:read' => Phase1McpReadScope.listingsRead,
    'market:read' => Phase1McpReadScope.marketRead,
    'account:read' => Phase1McpReadScope.accountRead,
    _ => Phase1McpReadScope.unknown,
  };
}

enum Phase3CategoryKey {
  @JsonValue('fashion.mens')
  fashionMens('fashion.mens'),
  @JsonValue('fashion.womens')
  fashionWomens('fashion.womens'),
  @JsonValue('fashion.kids')
  fashionKids('fashion.kids'),
  @JsonValue('fashion.footwear')
  fashionFootwear('fashion.footwear'),
  @JsonValue('fashion.watches')
  fashionWatches('fashion.watches'),
  @JsonValue('fashion.bags_accessories')
  fashionBagsAccessories('fashion.bags_accessories'),
  @JsonValue('fashion.ethnic_bridal')
  fashionEthnicBridal('fashion.ethnic_bridal'),
  @JsonValue('hobbies.books')
  hobbiesBooks('hobbies.books'),
  @JsonValue('hobbies.musical_instruments')
  hobbiesMusicalInstruments('hobbies.musical_instruments'),
  @JsonValue('hobbies.sports_fitness')
  hobbiesSportsFitness('hobbies.sports_fitness'),
  @JsonValue('hobbies.cycles_outdoor')
  hobbiesCyclesOutdoor('hobbies.cycles_outdoor'),
  @JsonValue('hobbies.art_collectibles')
  hobbiesArtCollectibles('hobbies.art_collectibles'),
  @JsonValue('hobbies.board_games')
  hobbiesBoardGames('hobbies.board_games'),
  @JsonValue('pets.dogs')
  petsDogs('pets.dogs'),
  @JsonValue('pets.cats')
  petsCats('pets.cats'),
  @JsonValue('pets.fish_aquarium')
  petsFishAquarium('pets.fish_aquarium'),
  @JsonValue('pets.birds_legal')
  petsBirdsLegal('pets.birds_legal'),
  @JsonValue('pets.food_accessories')
  petsFoodAccessories('pets.food_accessories'),
  @JsonValue('pets.adoption')
  petsAdoption('pets.adoption'),
  @JsonValue('commercial.machinery')
  commercialMachinery('commercial.machinery'),
  @JsonValue('commercial.restaurant_kitchen')
  commercialRestaurantKitchen('commercial.restaurant_kitchen'),
  @JsonValue('commercial.medical_clinic')
  commercialMedicalClinic('commercial.medical_clinic'),
  @JsonValue('commercial.office_pos')
  commercialOfficePos('commercial.office_pos'),
  @JsonValue('commercial.agricultural')
  commercialAgricultural('commercial.agricultural'),
  @JsonValue('commercial.wholesale_lot')
  commercialWholesaleLot('commercial.wholesale_lot'),
  @JsonValue('free.household')
  freeHousehold('free.household'),
  @JsonValue('free.books_study')
  freeBooksStudy('free.books_study'),
  @JsonValue('free.electronics')
  freeElectronics('free.electronics'),
  @JsonValue('free.furniture')
  freeFurniture('free.furniture'),
  @JsonValue('free.kids_baby')
  freeKidsBaby('free.kids_baby'),
  @JsonValue('free.moving_out')
  freeMovingOut('free.moving_out'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const Phase3CategoryKey(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == Phase3CategoryKey.unknown;

  String toJson() => wireValue;

  static Phase3CategoryKey fromJson(Object? raw) => switch (raw) {
    'fashion.mens' => Phase3CategoryKey.fashionMens,
    'fashion.womens' => Phase3CategoryKey.fashionWomens,
    'fashion.kids' => Phase3CategoryKey.fashionKids,
    'fashion.footwear' => Phase3CategoryKey.fashionFootwear,
    'fashion.watches' => Phase3CategoryKey.fashionWatches,
    'fashion.bags_accessories' => Phase3CategoryKey.fashionBagsAccessories,
    'fashion.ethnic_bridal' => Phase3CategoryKey.fashionEthnicBridal,
    'hobbies.books' => Phase3CategoryKey.hobbiesBooks,
    'hobbies.musical_instruments' => Phase3CategoryKey.hobbiesMusicalInstruments,
    'hobbies.sports_fitness' => Phase3CategoryKey.hobbiesSportsFitness,
    'hobbies.cycles_outdoor' => Phase3CategoryKey.hobbiesCyclesOutdoor,
    'hobbies.art_collectibles' => Phase3CategoryKey.hobbiesArtCollectibles,
    'hobbies.board_games' => Phase3CategoryKey.hobbiesBoardGames,
    'pets.dogs' => Phase3CategoryKey.petsDogs,
    'pets.cats' => Phase3CategoryKey.petsCats,
    'pets.fish_aquarium' => Phase3CategoryKey.petsFishAquarium,
    'pets.birds_legal' => Phase3CategoryKey.petsBirdsLegal,
    'pets.food_accessories' => Phase3CategoryKey.petsFoodAccessories,
    'pets.adoption' => Phase3CategoryKey.petsAdoption,
    'commercial.machinery' => Phase3CategoryKey.commercialMachinery,
    'commercial.restaurant_kitchen' => Phase3CategoryKey.commercialRestaurantKitchen,
    'commercial.medical_clinic' => Phase3CategoryKey.commercialMedicalClinic,
    'commercial.office_pos' => Phase3CategoryKey.commercialOfficePos,
    'commercial.agricultural' => Phase3CategoryKey.commercialAgricultural,
    'commercial.wholesale_lot' => Phase3CategoryKey.commercialWholesaleLot,
    'free.household' => Phase3CategoryKey.freeHousehold,
    'free.books_study' => Phase3CategoryKey.freeBooksStudy,
    'free.electronics' => Phase3CategoryKey.freeElectronics,
    'free.furniture' => Phase3CategoryKey.freeFurniture,
    'free.kids_baby' => Phase3CategoryKey.freeKidsBaby,
    'free.moving_out' => Phase3CategoryKey.freeMovingOut,
    _ => Phase3CategoryKey.unknown,
  };
}

enum Phase3ModeKey {
  @JsonValue('fashion')
  fashion('fashion'),
  @JsonValue('hobbies')
  hobbies('hobbies'),
  @JsonValue('pets')
  pets('pets'),
  @JsonValue('commercial')
  commercial('commercial'),
  @JsonValue('free')
  free('free'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const Phase3ModeKey(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == Phase3ModeKey.unknown;

  String toJson() => wireValue;

  static Phase3ModeKey fromJson(Object? raw) => switch (raw) {
    'fashion' => Phase3ModeKey.fashion,
    'hobbies' => Phase3ModeKey.hobbies,
    'pets' => Phase3ModeKey.pets,
    'commercial' => Phase3ModeKey.commercial,
    'free' => Phase3ModeKey.free,
    _ => Phase3ModeKey.unknown,
  };
}

enum PriceTrendGranularity {
  @JsonValue('WEEK')
  week('WEEK'),
  @JsonValue('MONTH')
  month('MONTH'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const PriceTrendGranularity(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == PriceTrendGranularity.unknown;

  String toJson() => wireValue;

  static PriceTrendGranularity fromJson(Object? raw) => switch (raw) {
    'WEEK' => PriceTrendGranularity.week,
    'MONTH' => PriceTrendGranularity.month,
    _ => PriceTrendGranularity.unknown,
  };
}

enum PriceVerdict {
  @JsonValue('GOOD')
  good('GOOD'),
  @JsonValue('FAIR')
  fair('FAIR'),
  @JsonValue('HIGH')
  high('HIGH'),
  @JsonValue('UNKNOWN')
  unknown('UNKNOWN');

  const PriceVerdict(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == PriceVerdict.unknown;

  String toJson() => wireValue;

  static PriceVerdict fromJson(Object? raw) => switch (raw) {
    'GOOD' => PriceVerdict.good,
    'FAIR' => PriceVerdict.fair,
    'HIGH' => PriceVerdict.high,
    'UNKNOWN' => PriceVerdict.unknown,
    _ => PriceVerdict.unknown,
  };
}

enum PublicApiKeyStatus {
  @JsonValue('ACTIVE')
  active('ACTIVE'),
  @JsonValue('REVOKED')
  revoked('REVOKED'),
  @JsonValue('EXPIRED')
  expired('EXPIRED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const PublicApiKeyStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == PublicApiKeyStatus.unknown;

  String toJson() => wireValue;

  static PublicApiKeyStatus fromJson(Object? raw) => switch (raw) {
    'ACTIVE' => PublicApiKeyStatus.active,
    'REVOKED' => PublicApiKeyStatus.revoked,
    'EXPIRED' => PublicApiKeyStatus.expired,
    _ => PublicApiKeyStatus.unknown,
  };
}

enum PublicApiScope {
  @JsonValue('public:listings:read')
  publicListingsRead('public:listings:read'),
  @JsonValue('public:catalog:read')
  publicCatalogRead('public:catalog:read'),
  @JsonValue('public:partners:quotes')
  publicPartnersQuotes('public:partners:quotes'),
  @JsonValue('public:partners:webhooks')
  publicPartnersWebhooks('public:partners:webhooks'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const PublicApiScope(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == PublicApiScope.unknown;

  String toJson() => wireValue;

  static PublicApiScope fromJson(Object? raw) => switch (raw) {
    'public:listings:read' => PublicApiScope.publicListingsRead,
    'public:catalog:read' => PublicApiScope.publicCatalogRead,
    'public:partners:quotes' => PublicApiScope.publicPartnersQuotes,
    'public:partners:webhooks' => PublicApiScope.publicPartnersWebhooks,
    _ => PublicApiScope.unknown,
  };
}

enum PublicApiTier {
  @JsonValue('SANDBOX')
  sandbox('SANDBOX'),
  @JsonValue('STARTER')
  starter('STARTER'),
  @JsonValue('PARTNER')
  partner('PARTNER'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const PublicApiTier(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == PublicApiTier.unknown;

  String toJson() => wireValue;

  static PublicApiTier fromJson(Object? raw) => switch (raw) {
    'SANDBOX' => PublicApiTier.sandbox,
    'STARTER' => PublicApiTier.starter,
    'PARTNER' => PublicApiTier.partner,
    _ => PublicApiTier.unknown,
  };
}

enum PublicListingDtoApiVersion {
  @JsonValue('v1')
  v1('v1'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const PublicListingDtoApiVersion(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == PublicListingDtoApiVersion.unknown;

  String toJson() => wireValue;

  static PublicListingDtoApiVersion fromJson(Object? raw) => switch (raw) {
    'v1' => PublicListingDtoApiVersion.v1,
    _ => PublicListingDtoApiVersion.unknown,
  };
}

enum PublicUserListingsStatus {
  @JsonValue('ACTIVE')
  active('ACTIVE'),
  @JsonValue('SOLD')
  sold('SOLD'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const PublicUserListingsStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == PublicUserListingsStatus.unknown;

  String toJson() => wireValue;

  static PublicUserListingsStatus fromJson(Object? raw) => switch (raw) {
    'ACTIVE' => PublicUserListingsStatus.active,
    'SOLD' => PublicUserListingsStatus.sold,
    _ => PublicUserListingsStatus.unknown,
  };
}

enum QuotaTier {
  @JsonValue('FREE')
  free('FREE'),
  @JsonValue('PRO')
  pro('PRO'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const QuotaTier(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == QuotaTier.unknown;

  String toJson() => wireValue;

  static QuotaTier fromJson(Object? raw) => switch (raw) {
    'FREE' => QuotaTier.free,
    'PRO' => QuotaTier.pro,
    _ => QuotaTier.unknown,
  };
}

enum ReadinessStatusValue {
  @JsonValue('ready')
  ready('ready'),
  @JsonValue('not_ready')
  notReady('not_ready'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const ReadinessStatusValue(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == ReadinessStatusValue.unknown;

  String toJson() => wireValue;

  static ReadinessStatusValue fromJson(Object? raw) => switch (raw) {
    'ready' => ReadinessStatusValue.ready,
    'not_ready' => ReadinessStatusValue.notReady,
    _ => ReadinessStatusValue.unknown,
  };
}

enum RefreshTokenState {
  @JsonValue('ACTIVE')
  active('ACTIVE'),
  @JsonValue('ROTATED')
  rotated('ROTATED'),
  @JsonValue('REVOKED')
  revoked('REVOKED'),
  @JsonValue('REUSE_COMPROMISED')
  reuseCompromised('REUSE_COMPROMISED'),
  @JsonValue('EXPIRED')
  expired('EXPIRED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const RefreshTokenState(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == RefreshTokenState.unknown;

  String toJson() => wireValue;

  static RefreshTokenState fromJson(Object? raw) => switch (raw) {
    'ACTIVE' => RefreshTokenState.active,
    'ROTATED' => RefreshTokenState.rotated,
    'REVOKED' => RefreshTokenState.revoked,
    'REUSE_COMPROMISED' => RefreshTokenState.reuseCompromised,
    'EXPIRED' => RefreshTokenState.expired,
    _ => RefreshTokenState.unknown,
  };
}

enum ReportReason {
  @JsonValue('SCAM')
  scam('SCAM'),
  @JsonValue('PROHIBITED_ITEM')
  prohibitedItem('PROHIBITED_ITEM'),
  @JsonValue('WRONG_CATEGORY')
  wrongCategory('WRONG_CATEGORY'),
  @JsonValue('DUPLICATE')
  duplicate('DUPLICATE'),
  @JsonValue('MISLEADING')
  misleading('MISLEADING'),
  @JsonValue('OFFENSIVE')
  offensive('OFFENSIVE'),
  @JsonValue('ALREADY_SOLD')
  alreadySold('ALREADY_SOLD'),
  @JsonValue('OTHER')
  other('OTHER'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const ReportReason(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == ReportReason.unknown;

  String toJson() => wireValue;

  static ReportReason fromJson(Object? raw) => switch (raw) {
    'SCAM' => ReportReason.scam,
    'PROHIBITED_ITEM' => ReportReason.prohibitedItem,
    'WRONG_CATEGORY' => ReportReason.wrongCategory,
    'DUPLICATE' => ReportReason.duplicate,
    'MISLEADING' => ReportReason.misleading,
    'OFFENSIVE' => ReportReason.offensive,
    'ALREADY_SOLD' => ReportReason.alreadySold,
    'OTHER' => ReportReason.other,
    _ => ReportReason.unknown,
  };
}

enum ReportStatus {
  @JsonValue('OPEN')
  open('OPEN'),
  @JsonValue('IN_REVIEW')
  inReview('IN_REVIEW'),
  @JsonValue('ACTIONED')
  actioned('ACTIONED'),
  @JsonValue('DISMISSED')
  dismissed('DISMISSED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const ReportStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == ReportStatus.unknown;

  String toJson() => wireValue;

  static ReportStatus fromJson(Object? raw) => switch (raw) {
    'OPEN' => ReportStatus.open,
    'IN_REVIEW' => ReportStatus.inReview,
    'ACTIONED' => ReportStatus.actioned,
    'DISMISSED' => ReportStatus.dismissed,
    _ => ReportStatus.unknown,
  };
}

enum ReportTargetType {
  @JsonValue('LISTING')
  listing('LISTING'),
  @JsonValue('USER')
  user('USER'),
  @JsonValue('MESSAGE')
  message('MESSAGE'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const ReportTargetType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == ReportTargetType.unknown;

  String toJson() => wireValue;

  static ReportTargetType fromJson(Object? raw) => switch (raw) {
    'LISTING' => ReportTargetType.listing,
    'USER' => ReportTargetType.user,
    'MESSAGE' => ReportTargetType.message,
    _ => ReportTargetType.unknown,
  };
}

enum ReservationHoldStatus {
  @JsonValue('PENDING_CAPTURE')
  pendingCapture('PENDING_CAPTURE'),
  @JsonValue('HELD')
  held('HELD'),
  @JsonValue('RELEASED_TO_SELLER')
  releasedToSeller('RELEASED_TO_SELLER'),
  @JsonValue('REFUNDED_TO_BUYER')
  refundedToBuyer('REFUNDED_TO_BUYER'),
  @JsonValue('EXPIRED')
  expired('EXPIRED'),
  @JsonValue('CANCELLED')
  cancelled('CANCELLED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const ReservationHoldStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == ReservationHoldStatus.unknown;

  String toJson() => wireValue;

  static ReservationHoldStatus fromJson(Object? raw) => switch (raw) {
    'PENDING_CAPTURE' => ReservationHoldStatus.pendingCapture,
    'HELD' => ReservationHoldStatus.held,
    'RELEASED_TO_SELLER' => ReservationHoldStatus.releasedToSeller,
    'REFUNDED_TO_BUYER' => ReservationHoldStatus.refundedToBuyer,
    'EXPIRED' => ReservationHoldStatus.expired,
    'CANCELLED' => ReservationHoldStatus.cancelled,
    _ => ReservationHoldStatus.unknown,
  };
}

enum ReservationRefundReason {
  @JsonValue('BUYER_CANCELLED_WITHIN_WINDOW')
  buyerCancelledWithinWindow('BUYER_CANCELLED_WITHIN_WINDOW'),
  @JsonValue('SELLER_NO_SHOW')
  sellerNoShow('SELLER_NO_SHOW'),
  @JsonValue('INSPECTION_FAILED')
  inspectionFailed('INSPECTION_FAILED'),
  @JsonValue('ITEM_MISREPRESENTED')
  itemMisrepresented('ITEM_MISREPRESENTED'),
  @JsonValue('MUTUAL_CANCELLATION')
  mutualCancellation('MUTUAL_CANCELLATION'),
  @JsonValue('HOLD_EXPIRED')
  holdExpired('HOLD_EXPIRED'),
  @JsonValue('ADMIN_DISPUTE_RESOLUTION')
  adminDisputeResolution('ADMIN_DISPUTE_RESOLUTION'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const ReservationRefundReason(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == ReservationRefundReason.unknown;

  String toJson() => wireValue;

  static ReservationRefundReason fromJson(Object? raw) => switch (raw) {
    'BUYER_CANCELLED_WITHIN_WINDOW' => ReservationRefundReason.buyerCancelledWithinWindow,
    'SELLER_NO_SHOW' => ReservationRefundReason.sellerNoShow,
    'INSPECTION_FAILED' => ReservationRefundReason.inspectionFailed,
    'ITEM_MISREPRESENTED' => ReservationRefundReason.itemMisrepresented,
    'MUTUAL_CANCELLATION' => ReservationRefundReason.mutualCancellation,
    'HOLD_EXPIRED' => ReservationRefundReason.holdExpired,
    'ADMIN_DISPUTE_RESOLUTION' => ReservationRefundReason.adminDisputeResolution,
    _ => ReservationRefundReason.unknown,
  };
}

enum RiskLevel {
  @JsonValue('LOW')
  low('LOW'),
  @JsonValue('MEDIUM')
  medium('MEDIUM'),
  @JsonValue('HIGH')
  high('HIGH'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const RiskLevel(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == RiskLevel.unknown;

  String toJson() => wireValue;

  static RiskLevel fromJson(Object? raw) => switch (raw) {
    'LOW' => RiskLevel.low,
    'MEDIUM' => RiskLevel.medium,
    'HIGH' => RiskLevel.high,
    _ => RiskLevel.unknown,
  };
}

enum RiskSignalType {
  @JsonValue('DUPLICATE_PHOTO')
  duplicatePhoto('DUPLICATE_PHOTO'),
  @JsonValue('PRICE_ANOMALY')
  priceAnomaly('PRICE_ANOMALY'),
  @JsonValue('NEW_ACCOUNT')
  newAccount('NEW_ACCOUNT'),
  @JsonValue('RELIST_SPAM')
  relistSpam('RELIST_SPAM'),
  @JsonValue('PROHIBITED_CONTENT')
  prohibitedContent('PROHIBITED_CONTENT'),
  @JsonValue('CHAT_ADVANCE_PAYMENT')
  chatAdvancePayment('CHAT_ADVANCE_PAYMENT'),
  @JsonValue('CHAT_PAYMENT_QR')
  chatPaymentQr('CHAT_PAYMENT_QR'),
  @JsonValue('CHAT_OFF_PLATFORM_LINK')
  chatOffPlatformLink('CHAT_OFF_PLATFORM_LINK'),
  @JsonValue('CHAT_OTP_REQUEST')
  chatOtpRequest('CHAT_OTP_REQUEST'),
  @JsonValue('MASS_MESSAGING')
  massMessaging('MASS_MESSAGING'),
  @JsonValue('SUSPICIOUS_MCP_SCRAPING')
  suspiciousMcpScraping('SUSPICIOUS_MCP_SCRAPING'),
  @JsonValue('HIGH_REPORT_VELOCITY')
  highReportVelocity('HIGH_REPORT_VELOCITY'),
  @JsonValue('COORDINATED_ABUSE')
  coordinatedAbuse('COORDINATED_ABUSE'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const RiskSignalType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == RiskSignalType.unknown;

  String toJson() => wireValue;

  static RiskSignalType fromJson(Object? raw) => switch (raw) {
    'DUPLICATE_PHOTO' => RiskSignalType.duplicatePhoto,
    'PRICE_ANOMALY' => RiskSignalType.priceAnomaly,
    'NEW_ACCOUNT' => RiskSignalType.newAccount,
    'RELIST_SPAM' => RiskSignalType.relistSpam,
    'PROHIBITED_CONTENT' => RiskSignalType.prohibitedContent,
    'CHAT_ADVANCE_PAYMENT' => RiskSignalType.chatAdvancePayment,
    'CHAT_PAYMENT_QR' => RiskSignalType.chatPaymentQr,
    'CHAT_OFF_PLATFORM_LINK' => RiskSignalType.chatOffPlatformLink,
    'CHAT_OTP_REQUEST' => RiskSignalType.chatOtpRequest,
    'MASS_MESSAGING' => RiskSignalType.massMessaging,
    'SUSPICIOUS_MCP_SCRAPING' => RiskSignalType.suspiciousMcpScraping,
    'HIGH_REPORT_VELOCITY' => RiskSignalType.highReportVelocity,
    'COORDINATED_ABUSE' => RiskSignalType.coordinatedAbuse,
    _ => RiskSignalType.unknown,
  };
}

enum SafeMeetSpotType {
  @JsonValue('TECHPARK_GATE')
  techparkGate('TECHPARK_GATE'),
  @JsonValue('POLICE_AID')
  policeAid('POLICE_AID'),
  @JsonValue('MALL')
  mall('MALL'),
  @JsonValue('FUEL_STATION')
  fuelStation('FUEL_STATION'),
  @JsonValue('METRO')
  metro('METRO'),
  @JsonValue('PUBLIC_LANDMARK')
  publicLandmark('PUBLIC_LANDMARK'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const SafeMeetSpotType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == SafeMeetSpotType.unknown;

  String toJson() => wireValue;

  static SafeMeetSpotType fromJson(Object? raw) => switch (raw) {
    'TECHPARK_GATE' => SafeMeetSpotType.techparkGate,
    'POLICE_AID' => SafeMeetSpotType.policeAid,
    'MALL' => SafeMeetSpotType.mall,
    'FUEL_STATION' => SafeMeetSpotType.fuelStation,
    'METRO' => SafeMeetSpotType.metro,
    'PUBLIC_LANDMARK' => SafeMeetSpotType.publicLandmark,
    _ => SafeMeetSpotType.unknown,
  };
}

enum SellerAnalyticsWindow {
  @JsonValue('7d')
  v7d('7d'),
  @JsonValue('30d')
  v30d('30d'),
  @JsonValue('90d')
  v90d('90d'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const SellerAnalyticsWindow(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == SellerAnalyticsWindow.unknown;

  String toJson() => wireValue;

  static SellerAnalyticsWindow fromJson(Object? raw) => switch (raw) {
    '7d' => SellerAnalyticsWindow.v7d,
    '30d' => SellerAnalyticsWindow.v30d,
    '90d' => SellerAnalyticsWindow.v90d,
    _ => SellerAnalyticsWindow.unknown,
  };
}

enum SendMessageKind {
  @JsonValue('TEXT')
  text('TEXT'),
  @JsonValue('IMAGE')
  image('IMAGE'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const SendMessageKind(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == SendMessageKind.unknown;

  String toJson() => wireValue;

  static SendMessageKind fromJson(Object? raw) => switch (raw) {
    'TEXT' => SendMessageKind.text,
    'IMAGE' => SendMessageKind.image,
    _ => SendMessageKind.unknown,
  };
}

enum SoldChannel {
  @JsonValue('SELLOX_CHAT')
  selloxChat('SELLOX_CHAT'),
  @JsonValue('EXTERNAL')
  external('EXTERNAL'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const SoldChannel(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == SoldChannel.unknown;

  String toJson() => wireValue;

  static SoldChannel fromJson(Object? raw) => switch (raw) {
    'SELLOX_CHAT' => SoldChannel.selloxChat,
    'EXTERNAL' => SoldChannel.external,
    _ => SoldChannel.unknown,
  };
}

enum SortOrder {
  @JsonValue('relevance')
  relevance('relevance'),
  @JsonValue('nearest')
  nearest('nearest'),
  @JsonValue('newest')
  newest('newest'),
  @JsonValue('price_asc')
  priceAsc('price_asc'),
  @JsonValue('price_desc')
  priceDesc('price_desc'),
  @JsonValue('best_value')
  bestValue('best_value'),
  @JsonValue('most_saved')
  mostSaved('most_saved'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const SortOrder(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == SortOrder.unknown;

  String toJson() => wireValue;

  static SortOrder fromJson(Object? raw) => switch (raw) {
    'relevance' => SortOrder.relevance,
    'nearest' => SortOrder.nearest,
    'newest' => SortOrder.newest,
    'price_asc' => SortOrder.priceAsc,
    'price_desc' => SortOrder.priceDesc,
    'best_value' => SortOrder.bestValue,
    'most_saved' => SortOrder.mostSaved,
    _ => SortOrder.unknown,
  };
}

enum TokenKind {
  @JsonValue('PAT')
  pat('PAT'),
  @JsonValue('OAUTH_ACCESS')
  oauthAccess('OAUTH_ACCESS'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const TokenKind(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == TokenKind.unknown;

  String toJson() => wireValue;

  static TokenKind fromJson(Object? raw) => switch (raw) {
    'PAT' => TokenKind.pat,
    'OAUTH_ACCESS' => TokenKind.oauthAccess,
    _ => TokenKind.unknown,
  };
}

enum TravelMode {
  @JsonValue('walk')
  walk('walk'),
  @JsonValue('two_wheeler')
  twoWheeler('two_wheeler'),
  @JsonValue('car')
  car('car'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const TravelMode(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == TravelMode.unknown;

  String toJson() => wireValue;

  static TravelMode fromJson(Object? raw) => switch (raw) {
    'walk' => TravelMode.walk,
    'two_wheeler' => TravelMode.twoWheeler,
    'car' => TravelMode.car,
    _ => TravelMode.unknown,
  };
}

enum UploadHttpMethod {
  @JsonValue('PUT')
  put('PUT'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const UploadHttpMethod(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == UploadHttpMethod.unknown;

  String toJson() => wireValue;

  static UploadHttpMethod fromJson(Object? raw) => switch (raw) {
    'PUT' => UploadHttpMethod.put,
    _ => UploadHttpMethod.unknown,
  };
}

enum UserModerationAction {
  @JsonValue('WARN_USER')
  warnUser('WARN_USER'),
  @JsonValue('SUSPEND_USER')
  suspendUser('SUSPEND_USER'),
  @JsonValue('UNSUSPEND_USER')
  unsuspendUser('UNSUSPEND_USER'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const UserModerationAction(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == UserModerationAction.unknown;

  String toJson() => wireValue;

  static UserModerationAction fromJson(Object? raw) => switch (raw) {
    'WARN_USER' => UserModerationAction.warnUser,
    'SUSPEND_USER' => UserModerationAction.suspendUser,
    'UNSUSPEND_USER' => UserModerationAction.unsuspendUser,
    _ => UserModerationAction.unknown,
  };
}

enum UserRole {
  @JsonValue('USER')
  user('USER'),
  @JsonValue('MODERATOR')
  moderator('MODERATOR'),
  @JsonValue('ADMIN')
  admin('ADMIN'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const UserRole(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == UserRole.unknown;

  String toJson() => wireValue;

  static UserRole fromJson(Object? raw) => switch (raw) {
    'USER' => UserRole.user,
    'MODERATOR' => UserRole.moderator,
    'ADMIN' => UserRole.admin,
    _ => UserRole.unknown,
  };
}

enum UserStatus {
  @JsonValue('ACTIVE')
  active('ACTIVE'),
  @JsonValue('SUSPENDED')
  suspended('SUSPENDED'),
  @JsonValue('DELETED')
  deleted('DELETED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const UserStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == UserStatus.unknown;

  String toJson() => wireValue;

  static UserStatus fromJson(Object? raw) => switch (raw) {
    'ACTIVE' => UserStatus.active,
    'SUSPENDED' => UserStatus.suspended,
    'DELETED' => UserStatus.deleted,
    _ => UserStatus.unknown,
  };
}

enum VerificationStatus {
  @JsonValue('PENDING')
  pending('PENDING'),
  @JsonValue('VERIFIED')
  verified('VERIFIED'),
  @JsonValue('REJECTED')
  rejected('REJECTED'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const VerificationStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == VerificationStatus.unknown;

  String toJson() => wireValue;

  static VerificationStatus fromJson(Object? raw) => switch (raw) {
    'PENDING' => VerificationStatus.pending,
    'VERIFIED' => VerificationStatus.verified,
    'REJECTED' => VerificationStatus.rejected,
    _ => VerificationStatus.unknown,
  };
}

enum VerificationType {
  @JsonValue('PHONE')
  phone('PHONE'),
  @JsonValue('EMAIL')
  email('EMAIL'),
  @JsonValue('GOVT_ID')
  govtId('GOVT_ID'),
  @JsonValue('DEALER_GST')
  dealerGst('DEALER_GST'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const VerificationType(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == VerificationType.unknown;

  String toJson() => wireValue;

  static VerificationType fromJson(Object? raw) => switch (raw) {
    'PHONE' => VerificationType.phone,
    'EMAIL' => VerificationType.email,
    'GOVT_ID' => VerificationType.govtId,
    'DEALER_GST' => VerificationType.dealerGst,
    _ => VerificationType.unknown,
  };
}

enum VisibleWhenOperator {
  @JsonValue('eq')
  eq('eq'),
  @JsonValue('neq')
  neq('neq'),
  @JsonValue('in')
  inList('in'),
  @JsonValue('not_in')
  notIn('not_in'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const VisibleWhenOperator(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == VisibleWhenOperator.unknown;

  String toJson() => wireValue;

  static VisibleWhenOperator fromJson(Object? raw) => switch (raw) {
    'eq' => VisibleWhenOperator.eq,
    'neq' => VisibleWhenOperator.neq,
    'in' => VisibleWhenOperator.inList,
    'not_in' => VisibleWhenOperator.notIn,
    _ => VisibleWhenOperator.unknown,
  };
}

enum VisitCompletionOutcome {
  @JsonValue('COMPLETED')
  completed('COMPLETED'),
  @JsonValue('NO_SHOW')
  noShow('NO_SHOW'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const VisitCompletionOutcome(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == VisitCompletionOutcome.unknown;

  String toJson() => wireValue;

  static VisitCompletionOutcome fromJson(Object? raw) => switch (raw) {
    'COMPLETED' => VisitCompletionOutcome.completed,
    'NO_SHOW' => VisitCompletionOutcome.noShow,
    _ => VisitCompletionOutcome.unknown,
  };
}

enum VisitStatus {
  @JsonValue('PROPOSED')
  proposed('PROPOSED'),
  @JsonValue('CONFIRMED')
  confirmed('CONFIRMED'),
  @JsonValue('RESCHEDULED')
  rescheduled('RESCHEDULED'),
  @JsonValue('CANCELLED')
  cancelled('CANCELLED'),
  @JsonValue('COMPLETED')
  completed('COMPLETED'),
  @JsonValue('NO_SHOW')
  noShow('NO_SHOW'),
  @JsonValue('__UNKNOWN__')
  unknown('__UNKNOWN__');

  const VisitStatus(this.wireValue);

  final String wireValue;

  bool get isUnknown => this == VisitStatus.unknown;

  String toJson() => wireValue;

  static VisitStatus fromJson(Object? raw) => switch (raw) {
    'PROPOSED' => VisitStatus.proposed,
    'CONFIRMED' => VisitStatus.confirmed,
    'RESCHEDULED' => VisitStatus.rescheduled,
    'CANCELLED' => VisitStatus.cancelled,
    'COMPLETED' => VisitStatus.completed,
    'NO_SHOW' => VisitStatus.noShow,
    _ => VisitStatus.unknown,
  };
}
