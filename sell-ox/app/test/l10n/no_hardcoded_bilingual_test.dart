import 'dart:io';
import 'package:flutter_test/flutter_test.dart';

/// Files still migrating off hardcoded `isMl ?` / `languageCode == 'ml'` checks.
/// Wave 2 agents remove their files as they convert them to ARB keys.
/// After Phase 3, this list must be empty.
const Set<String> _allowList = <String>{
  'lib/core/l10n/locale_provider.dart',
  'lib/core/mode/mode_config_provider.dart',
  'lib/core/mode/mode_key.dart',
  'lib/core/mode/visible_when_evaluator.dart',
  'lib/core/push/fcm_service.dart',
  'lib/core/router/app_router.dart',
  'lib/core/theme/sellox_mode_theme_extension.dart',
  'lib/core/theme/sellox_typography.dart',
  'lib/core/utils/inr_formatter.dart',
  'lib/core/utils/ist_date_formatter.dart',
  'lib/core/utils/unit_pricing.dart',
  'lib/core/widgets/mode_selector_sheet.dart',
  'lib/core/widgets/mode_top_bar.dart',
  'lib/core/widgets/sx_bottom_nav.dart',
  'lib/core/widgets/sx_facet_filter_sheet.dart',
  'lib/core/widgets/sx_fair_price_badge.dart',
  'lib/core/widgets/sx_force_update_gate.dart',
  'lib/core/widgets/sx_listing_card.dart',
  'lib/core/widgets/sx_offline_banner.dart',
  'lib/core/widgets/sx_price_pin.dart',
  'lib/core/widgets/sx_safety_nudge_banner.dart',
  'lib/core/widgets/sx_schema_form_field.dart',
  'lib/features/agent_actions/domain/agent_actions_models.dart',
  'lib/features/agent_actions/presentation/agent_actions_strings.dart',
  'lib/features/agent_actions/presentation/screens/agent_actions_inbox_screen.dart',
  'lib/features/ai_connect/domain/ai_connect_models.dart',
  'lib/features/ai_connect/presentation/ai_connect_strings.dart',
  'lib/features/ai_connect/presentation/screens/connect_ai_screen.dart',
  'lib/features/ai_connect/presentation/widgets/ai_connect_p2_widgets.dart',
  'lib/features/ai_connect/presentation/widgets/ai_connect_p3_widgets.dart',
  'lib/features/alerts/presentation/alerts_strings.dart',
  'lib/features/alerts/presentation/screens/alerts_screen.dart',
  'lib/features/alerts/presentation/widgets/alerts_p2_widgets.dart',
  'lib/features/assistant/domain/assistant_models.dart',
  'lib/features/assistant/presentation/assistant_strings.dart',
  'lib/features/assistant/presentation/screens/assistant_screen.dart',
  'lib/features/auth/presentation/screens/login_screen.dart',
  'lib/features/browse/domain/browse_p2_models.dart',
  'lib/features/browse/presentation/browse_strings.dart',
  'lib/features/browse/presentation/screens/browse_feed_screen.dart',
  'lib/features/compare/presentation/compare_strings.dart',
  'lib/features/compare/presentation/screens/compare_screen.dart',
  'lib/features/deals/domain/deals_p2_models.dart',
  'lib/features/deals/domain/deals_p3_models.dart',
  'lib/features/deals/presentation/deals_strings.dart',
  'lib/features/deals/presentation/screens/chat_thread_screen.dart',
  'lib/features/deals/presentation/screens/deals_inbox_screen.dart',
  'lib/features/deals/presentation/widgets/masked_call_button.dart',
  'lib/features/deals/presentation/widgets/sx_chat_scam_banner.dart',
  'lib/features/deals/presentation/widgets/sx_deal_stage_timeline.dart',
  'lib/features/deals/presentation/widgets/sx_offer_card.dart',
  'lib/features/deals/presentation/widgets/sx_visit_schedule_card.dart',
  'lib/features/explore/domain/explore_p2_models.dart',
  'lib/features/explore/presentation/explore_strings.dart',
  'lib/features/explore/presentation/screens/explore_map_screen.dart',
  'lib/features/explore/presentation/widgets/p2_explore_overlays.dart',
  'lib/features/explore/presentation/widgets/p3_safe_meet_spot_picker.dart',
  'lib/features/explore/presentation/widgets/sx_map_peek_carousel.dart',
  'lib/features/explore/presentation/widgets/sx_radius_selector_sheet.dart',
  'lib/features/listing/domain/listing_p2_models.dart',
  'lib/features/listing/presentation/listing_strings.dart',
  'lib/features/listing/presentation/screens/listing_detail_screen.dart',
  'lib/features/listing/presentation/screens/listing_gallery_screen.dart',
  'lib/features/listing/presentation/widgets/p2_listing_widgets.dart',
  'lib/features/listing/presentation/widgets/p3_listing_widgets.dart',
  'lib/features/me/domain/referral_models.dart',
  'lib/features/me/presentation/me_strings.dart',
  'lib/features/me/presentation/screens/me_dashboard_screen.dart',
  'lib/features/me/presentation/screens/my_listings_screen.dart',
  'lib/features/me/presentation/screens/referral_dashboard_screen.dart',
  'lib/features/me/presentation/widgets/me_p2_widgets.dart',
  'lib/features/me/presentation/widgets/me_p3_batch_draft_queue.dart',
  'lib/features/me/presentation/widgets/me_p3_funnel_analytics_card.dart',
  'lib/features/notifications/domain/notification_models.dart',
  'lib/features/notifications/presentation/notifications_strings.dart',
  'lib/features/notifications/presentation/screens/notifications_screen.dart',
  'lib/features/onboarding/presentation/screens/onboarding_screen.dart',
  'lib/features/saved/presentation/saved_strings.dart',
  'lib/features/saved/presentation/screens/saved_items_screen.dart',
  'lib/features/saved/presentation/widgets/saved_p2_widgets.dart',
  'lib/features/search/domain/search_p2_models.dart',
  'lib/features/search/presentation/screens/search_screen.dart',
  'lib/features/search/presentation/screens/visual_image_search_screen.dart',
  'lib/features/search/presentation/search_strings.dart',
  'lib/features/search/presentation/widgets/p2_search_inputs.dart',
  'lib/features/sell/domain/sell_p2_models.dart',
  'lib/features/seller/domain/seller_models.dart',
  'lib/features/seller/presentation/screens/public_seller_screen.dart',
  'lib/features/seller/presentation/seller_strings.dart',
  'lib/features/seller/presentation/widgets/seller_p3_review_widgets.dart',
  'lib/features/sell/presentation/screens/sell_wizard_screen.dart',
  'lib/features/sell/presentation/sell_strings.dart',
  'lib/features/sell/presentation/widgets/ai_draft_card.dart',
  'lib/features/sell/presentation/widgets/pre_publish_hints_banner.dart',
  'lib/features/sell/presentation/widgets/sell_boundary_drawer.dart',
  'lib/features/sell/presentation/widgets/short_video_slot.dart',
  'lib/features/settings/presentation/screens/help_faq_screen.dart',
  'lib/features/settings/presentation/screens/settings_screen.dart',
  'lib/features/settings/presentation/settings_strings.dart',
  'lib/features/settings/presentation/widgets/send_feedback_sheet.dart',
  'lib/features/settings/presentation/widgets/settings_p2_widgets.dart',
  'lib/features/verification/presentation/screens/verification_screen.dart',
  'lib/features/verification/presentation/verification_strings.dart',
  'lib/features/verification/presentation/widgets/verification_p3_widgets.dart',
};

void main() {
  test('no new hardcoded isMl bilingual checks outside allow-list', () {
    final pattern = RegExp(r"isMl\s*\?|languageCode\s*==\s*'ml'");
    final libDir = Directory('lib');
    final offenders = <String>[];
    for (final entity in libDir.listSync(recursive: true).whereType<File>()) {
      final rel = entity.path.replaceAll('\\', '/');
      if (!rel.endsWith('.dart') || rel.contains('/generated/')) continue;
      if (_allowList.contains(rel)) continue;
      if (pattern.hasMatch(entity.readAsStringSync())) {
        offenders.add(rel);
      }
    }
    offenders.sort();
    expect(offenders, isEmpty, reason: 'Move bilingual strings to ARB instead of adding isMl checks: $offenders');
  });
}
