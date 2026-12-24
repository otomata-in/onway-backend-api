import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/ai/byo_ai_models.dart';
import 'package:sellox/core/ai/byo_ai_service.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';

/// Settings card allowing users to plug in their own AI API key on-device
/// for zero-platform-cost listing translation.
class ByoAiSettingsSection extends ConsumerStatefulWidget {
  const ByoAiSettingsSection({super.key});

  @override
  ConsumerState<ByoAiSettingsSection> createState() =>
      _ByoAiSettingsSectionState();
}

class _ByoAiSettingsSectionState extends ConsumerState<ByoAiSettingsSection> {
  final TextEditingController _apiKeyController = TextEditingController();
  final TextEditingController _modelController = TextEditingController();
  final TextEditingController _baseUrlController = TextEditingController();

  ByoAiProvider _selectedProvider = ByoAiProvider.gemini;
  bool _obscureKey = true;
  bool _isExpanded = false;
  bool _isTesting = false;
  bool _isSaving = false;
  String? _feedbackMessage;
  bool _feedbackIsError = false;

  @override
  void dispose() {
    _apiKeyController.dispose();
    _modelController.dispose();
    _baseUrlController.dispose();
    super.dispose();
  }

  void _openForm(ByoAiConfig config) {
    setState(() {
      _selectedProvider = config.provider;
      _modelController.text = config.effectiveModel;
      _baseUrlController.text = config.provider == ByoAiProvider.openaiCompatible
          ? config.baseUrl
          : config.provider.defaultBaseUrl;
      _apiKeyController.clear();
      _feedbackMessage = null;
      _feedbackIsError = false;
      _isExpanded = true;
    });
  }

  void _selectProvider(ByoAiProvider provider) {
    setState(() {
      _selectedProvider = provider;
      _modelController.text = provider.defaultModel;
      _baseUrlController.text = provider.defaultBaseUrl;
      _feedbackMessage = null;
      _feedbackIsError = false;
    });
  }

  ByoAiConfig _buildDraftConfig(ByoAiConfig existing) {
    final modelText = _modelController.text.trim();
    final baseUrlText = _baseUrlController.text.trim();
    return existing.copyWith(
      enabled: true,
      provider: _selectedProvider,
      model: modelText.isNotEmpty ? modelText : _selectedProvider.defaultModel,
      baseUrl: _selectedProvider == ByoAiProvider.openaiCompatible
          ? baseUrlText
          : _selectedProvider.defaultBaseUrl,
    );
  }

  Future<void> _onTestConnection(ByoAiConfig existing) async {
    setState(() {
      _isTesting = true;
      _feedbackMessage = null;
      _feedbackIsError = false;
    });
    try {
      final service = ref.read(byoAiServiceProvider);
      var key = _apiKeyController.text.trim();
      if (key.isEmpty && existing.hasApiKey) {
        key = (await service.loadApiKey()) ?? '';
      }
      if (key.isEmpty) {
        throw const ByoAiException('Please enter your API key to test.');
      }
      final draft = _buildDraftConfig(existing);
      await service.testConnection(draft, key);
      if (!mounted) return;
      setState(() {
        _feedbackMessage =
            'Connection successful with ${_selectedProvider.displayName}.';
        _feedbackIsError = false;
      });
    } on ByoAiException catch (e) {
      if (!mounted) return;
      setState(() {
        _feedbackMessage = e.message;
        _feedbackIsError = true;
      });
    } on Object {
      if (!mounted) return;
      setState(() {
        _feedbackMessage = 'Could not verify the connection. Please check your key and URL.';
        _feedbackIsError = true;
      });
    } finally {
      if (mounted) {
        setState(() => _isTesting = false);
      }
    }
  }

  Future<void> _onSave(ByoAiConfig existing) async {
    setState(() {
      _isSaving = true;
      _feedbackMessage = null;
      _feedbackIsError = false;
    });
    try {
      final enteredKey = _apiKeyController.text.trim();
      if (enteredKey.isEmpty && !existing.hasApiKey) {
        throw const ByoAiException('Please enter an API key before saving.');
      }
      final draft = _buildDraftConfig(existing);
      await ref.read(byoAiConfigProvider.notifier).saveConfigAndKey(
            draft,
            apiKey: enteredKey.isNotEmpty ? enteredKey : null,
          );
      if (!mounted) return;
      _apiKeyController.clear();
      setState(() {
        _isExpanded = false;
        _feedbackMessage = null;
        _feedbackIsError = false;
      });
      ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
        SnackBar(
          content: Text(
            'Saved ${draft.provider.displayName} key securely on this device.',
          ),
        ),
      );
    } on ByoAiException catch (e) {
      if (!mounted) return;
      setState(() {
        _feedbackMessage = e.message;
        _feedbackIsError = true;
      });
    } on Object {
      if (!mounted) return;
      setState(() {
        _feedbackMessage = 'Could not save your AI configuration.';
        _feedbackIsError = true;
      });
    } finally {
      if (mounted) {
        setState(() => _isSaving = false);
      }
    }
  }

  Future<void> _onRemoveKey() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Remove AI key?'),
        content: const Text(
          'This removes your API key and AI settings from this device.',
        ),
        actions: <Widget>[
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Remove key'),
          ),
        ],
      ),
    );
    if (confirmed == true && mounted) {
      await ref.read(byoAiConfigProvider.notifier).clearCredentials();
      setState(() {
        _isExpanded = false;
        _feedbackMessage = null;
        _apiKeyController.clear();
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final modeTheme = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final configAsync = ref.watch(byoAiConfigProvider);
    final config = configAsync.valueOrNull ?? const ByoAiConfig();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        Text('Connect your AI (Optional)', style: modeTheme.typography.title),
        const SizedBox(height: SellOxSpacing.sm),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(SellOxSpacing.md),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Text(
                  'Keep Sell-Ox free — use your own AI key (Gemini, OpenAI, '
                  'Anthropic, or custom HTTPS) for Ask AI and listing translation. '
                  'Stored only on this device; calls go directly to your AI provider.',
                  style: modeTheme.typography.bodySm,
                ),
                const SizedBox(height: SellOxSpacing.md),
                if (config.isConnected) ...<Widget>[
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: SellOxSpacing.sm + 2,
                      vertical: SellOxSpacing.xs + 2,
                    ),
                    decoration: BoxDecoration(
                      color: isDark
                          ? SellOxColors.verifiedGreen.withValues(alpha: 0.2)
                          : SellOxColors.verifiedGreen.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(SellOxRadius.sm),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: <Widget>[
                        const Icon(
                          Icons.verified_user_outlined,
                          size: 16,
                          color: SellOxColors.verifiedGreen,
                        ),
                        const SizedBox(width: 6),
                        Flexible(
                          child: Text(
                            'Connected · ${config.provider.displayName} · '
                            '${config.apiKeyLast4.isNotEmpty ? '••••${config.apiKeyLast4}' : '••••'}',
                            style: modeTheme.typography.badge.copyWith(
                              color: SellOxColors.verifiedGreen,
                            ),
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: SellOxSpacing.xs),
                  SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Auto-translate listings'),
                    subtitle: const Text(
                      'Automatically translate English listings when viewing in another language.',
                    ),
                    value: config.autoTranslateListings,
                    onChanged: (v) => ref
                        .read(byoAiConfigProvider.notifier)
                        .setAutoTranslate(v),
                  ),
                  Wrap(
                    spacing: SellOxSpacing.sm,
                    runSpacing: SellOxSpacing.xs,
                    children: <Widget>[
                      OutlinedButton.icon(
                        onPressed: () => _openForm(config),
                        icon: const Icon(Icons.edit_outlined, size: 18),
                        label: const Text('Edit key'),
                      ),
                      TextButton.icon(
                        onPressed: _onRemoveKey,
                        icon: Icon(
                          Icons.delete_outline_rounded,
                          size: 18,
                          color: isDark
                              ? SellOxColors.dangerRedTextDark
                              : SellOxColors.dangerRed,
                        ),
                        label: Text(
                          'Remove key',
                          style: TextStyle(
                            color: isDark
                                ? SellOxColors.dangerRedTextDark
                                : SellOxColors.dangerRed,
                          ),
                        ),
                      ),
                    ],
                  ),
                ] else if (!_isExpanded) ...<Widget>[
                  Wrap(
                    spacing: SellOxSpacing.sm,
                    runSpacing: SellOxSpacing.xs,
                    children: <Widget>[
                      FilledButton.icon(
                        key: const ValueKey<String>('byo_ai_connect_btn'),
                        onPressed: () => _openForm(config),
                        icon: const Icon(Icons.key_rounded, size: 18),
                        label: const Text('Connect AI key'),
                      ),
                      OutlinedButton.icon(
                        key: const ValueKey<String>('byo_ai_open_mcp_btn'),
                        onPressed: () => context.push(RoutePaths.meAi),
                        icon: const Icon(Icons.hub_outlined, size: 18),
                        label: const Text('Connect MCP'),
                      ),
                    ],
                  ),
                ],
                if (_isExpanded) ...<Widget>[
                  if (config.isConnected)
                    const Divider(height: SellOxSpacing.lg),
                  Text('Provider', style: modeTheme.typography.badge),
                  const SizedBox(height: SellOxSpacing.xs),
                  Wrap(
                    spacing: SellOxSpacing.sm,
                    runSpacing: SellOxSpacing.xs,
                    children: ByoAiProvider.values.map((provider) {
                      return ChoiceChip(
                        label: Text(provider.displayName),
                        selected: _selectedProvider == provider,
                        onSelected: (_) => _selectProvider(provider),
                      );
                    }).toList(growable: false),
                  ),
                  const SizedBox(height: SellOxSpacing.md),
                  TextField(
                    controller: _apiKeyController,
                    obscureText: _obscureKey,
                    enableSuggestions: false,
                    autocorrect: false,
                    decoration: InputDecoration(
                      labelText: 'API key',
                      hintText: config.isConnected &&
                              config.provider == _selectedProvider
                          ? 'Leave blank to keep existing key'
                          : _selectedProvider.apiKeyHint,
                      border: const OutlineInputBorder(),
                      suffixIcon: IconButton(
                        tooltip: _obscureKey ? 'Show key' : 'Hide key',
                        icon: Icon(
                          _obscureKey
                              ? Icons.visibility_outlined
                              : Icons.visibility_off_outlined,
                        ),
                        onPressed: () =>
                            setState(() => _obscureKey = !_obscureKey),
                      ),
                    ),
                  ),
                  const SizedBox(height: SellOxSpacing.md),
                  TextField(
                    controller: _modelController,
                    enableSuggestions: false,
                    autocorrect: false,
                    decoration: InputDecoration(
                      labelText: 'Model',
                      hintText: _selectedProvider.defaultModel,
                      border: const OutlineInputBorder(),
                    ),
                  ),
                  if (_selectedProvider ==
                      ByoAiProvider.openaiCompatible) ...<Widget>[
                    const SizedBox(height: SellOxSpacing.md),
                    TextField(
                      controller: _baseUrlController,
                      keyboardType: TextInputType.url,
                      enableSuggestions: false,
                      autocorrect: false,
                      decoration: const InputDecoration(
                        labelText: 'Custom HTTPS Base URL',
                        hintText: 'https://api.groq.com/openai',
                        border: OutlineInputBorder(),
                      ),
                    ),
                  ],
                  if (_feedbackMessage != null) ...<Widget>[
                    const SizedBox(height: SellOxSpacing.sm),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(SellOxSpacing.sm),
                      decoration: BoxDecoration(
                        color: _feedbackIsError
                            ? (isDark
                                ? SellOxColors.dangerRedSoftDark
                                : SellOxColors.dangerRedSoftLight)
                            : SellOxColors.verifiedGreen.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(SellOxRadius.sm),
                      ),
                      child: Text(
                        _feedbackMessage!,
                        style: modeTheme.typography.bodySm.copyWith(
                          color: _feedbackIsError
                              ? (isDark
                                  ? SellOxColors.dangerRedTextDark
                                  : SellOxColors.dangerRedTextLight)
                              : SellOxColors.verifiedGreen,
                        ),
                      ),
                    ),
                  ],
                  const SizedBox(height: SellOxSpacing.md),
                  Wrap(
                    spacing: SellOxSpacing.sm,
                    runSpacing: SellOxSpacing.xs,
                    children: <Widget>[
                      OutlinedButton.icon(
                        onPressed: _isTesting || _isSaving
                            ? null
                            : () => _onTestConnection(config),
                        icon: _isTesting
                            ? const SizedBox(
                                width: 16,
                                height: 16,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                ),
                              )
                            : const Icon(Icons.network_check_rounded, size: 18),
                        label: const Text('Test connection'),
                      ),
                      FilledButton.icon(
                        onPressed: _isTesting || _isSaving
                            ? null
                            : () => _onSave(config),
                        icon: _isSaving
                            ? const SizedBox(
                                width: 16,
                                height: 16,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                ),
                              )
                            : const Icon(Icons.lock_outline_rounded, size: 18),
                        label: const Text('Save on device'),
                      ),
                      TextButton(
                        onPressed: _isTesting || _isSaving
                            ? null
                            : () => setState(() {
                                  _isExpanded = false;
                                  _feedbackMessage = null;
                                  _apiKeyController.clear();
                                }),
                        child: const Text('Cancel'),
                      ),
                    ],
                  ),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }
}
