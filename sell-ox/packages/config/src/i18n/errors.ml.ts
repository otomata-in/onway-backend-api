/**
 * Canonical Malayalam (`ml`) Error Message & Parameterized Template Catalogs.
 *
 * Covers all 20 canonical ErrorCode values from docs/00_FOUNDATION_DECISIONS.md §8
 * and docs/04_BACKEND_API_SPEC.md §1.5 with 100% placeholder key parity against `errors.en.ts`.
 */

import type { I18nErrorCode } from './errors.en.js';

/**
 * Default standalone Malayalam (`ml`) error messages.
 */
export const ERROR_MESSAGES_ML: Readonly<Record<I18nErrorCode, string>> = Object.freeze({
  VALIDATION_ERROR: 'ദയവായി അടയാളപ്പെടുത്തിയ വിവരങ്ങൾ പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കുക.',
  UNAUTHORIZED: 'തുടരുന്നതിന് ദയവായി സൈൻ ഇൻ ചെയ്യുക.',
  TOKEN_EXPIRED: 'നിങ്ങളുടെ സെഷൻ കാലാവധി കഴിഞ്ഞു. ദയവായി വീണ്ടും സൈൻ ഇൻ ചെയ്യുക.',
  FORBIDDEN: 'ഈ പ്രവൃത്തി ചെയ്യാൻ നിങ്ങൾക്ക് അനുമതിയില്ല.',
  INSUFFICIENT_SCOPE: 'ഈ പ്രവൃത്തിക്ക് ആവശ്യമായ ടോക്കൺ അനുമതി (സ്കോപ്പ്) ലഭ്യമല്ല.',
  NOT_FOUND: 'നിങ്ങൾ തിരഞ്ഞ വിവരം കണ്ടെത്താനായില്ല അല്ലെങ്കിൽ ഇപ്പോൾ ലഭ്യമല്ല.',
  CONFLICT: 'നിലവിലെ അവസ്ഥയുമായി ഈ പ്രവൃത്തി പൊരുത്തപ്പെടുന്നില്ല. പേജ് പുതുക്കി വീണ്ടും ശ്രമിക്കുക.',
  LISTING_NOT_EDITABLE: 'നിലവിലെ അവസ്ഥയിൽ ഈ പരസ്യം തിരുത്താൻ കഴിയില്ല.',
  INVALID_STATE_TRANSITION: 'നിലവിലെ അവസ്ഥയിൽ ഈ മാറ്റം അനുവദനീയമല്ല. ദയവായി പുതുക്കി വീണ്ടും ശ്രമിക്കുക.',
  OFFER_NOT_ALLOWED: 'ഈ പരസ്യത്തിൽ ഇപ്പോൾ ഓഫർ നൽകാൻ കഴിയില്ല.',
  APPROVAL_REQUIRED: 'ഈ AI പ്രവൃത്തി നടപ്പിലാക്കാൻ ഏജന്റ് ആക്ഷൻ ഇൻബോക്സിൽ നിങ്ങളുടെ അനുമതി ആവശ്യമാണ്.',
  PAYLOAD_TOO_LARGE: 'അപ്‌ലോഡ് ചെയ്ത ഫയലിന്റെ വലുപ്പം അനുവദനീയമായ പരിധിയേക്കാൾ കൂടുതലാണ്.',
  UNSUPPORTED_MEDIA_TYPE: 'ഈ ഫയൽ ഫോർമാറ്റ് പിന്തുണയ്ക്കുന്നില്ല. JPEG, PNG, WebP അല്ലെങ്കിൽ MP4 ഉപയോഗിക്കുക.',
  RATE_LIMITED: 'വളരെയധികം അഭ്യർത്ഥനകൾ ലഭിച്ചു. അല്പസമയം കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കുക.',
  QUOTA_EXCEEDED: 'നിങ്ങളുടെ അക്കൗണ്ടിൽ അനുവദിച്ചിട്ടുള്ള പരിധി പൂർത്തിയായി.',
  OTP_INVALID: 'നിങ്ങൾ നൽകിയ ഒടിപി കോഡ് തെറ്റാണ്. ദയവായി വീണ്ടും ശ്രമിക്കുക.',
  OTP_EXPIRED: 'ഈ ഒടിപി കോഡിന്റെ കാലാവധി കഴിഞ്ഞു. ദയവായി പുതിയ കോഡ് ആവശ്യപ്പെടുക.',
  OTP_TOO_MANY_ATTEMPTS: 'ഒടിപി ശ്രമങ്ങളുടെ പരിധി കഴിഞ്ഞു. അല്പസമയം കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കുക.',
  UPSTREAM_UNAVAILABLE: 'സേവനം താൽക്കാലികമായി ലഭ്യമല്ല. അല്പസമയം കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കുക.',
  INTERNAL_ERROR: 'സാങ്കേതിക തകരാർ സംഭവിച്ചു. ദയവായി അല്പസമയം കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കുക.',
});

/**
 * Context-aware Malayalam (`ml`) error templates with exact `{{placeholder}}` parity to `ERROR_TEMPLATES_EN`.
 */
export const ERROR_TEMPLATES_ML: Readonly<Record<I18nErrorCode, string>> = Object.freeze({
  VALIDATION_ERROR: '{{field}} എന്ന ഫീൽഡിലെ വിവരം ശരിയല്ല. ദയവായി പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കുക.',
  UNAUTHORIZED: '{{reason}} കാരണം തിരിച്ചറിയൽ പരാജയപ്പെട്ടു. ദയവായി വീണ്ടും സൈൻ ഇൻ ചെയ്യുക.',
  TOKEN_EXPIRED: '{{expiredAt}}-ന് നിങ്ങളുടെ സെഷൻ കാലാവധി കഴിഞ്ഞു. വീണ്ടും സൈൻ ഇൻ ചെയ്യുക.',
  FORBIDDEN: 'അനുമതി നിഷേധിച്ചു: {{reason}}.',
  INSUFFICIENT_SCOPE: 'ആവശ്യമായ അനുമതി സ്കോപ്പ് ലഭ്യമല്ല: {{requiredScope}}.',
  NOT_FOUND: '{{resource}} കണ്ടെത്താനായില്ല അല്ലെങ്കിൽ ഇപ്പോൾ ലഭ്യമല്ല.',
  CONFLICT: '{{resource}} നിലവിലെ അവസ്ഥയുമായി പൊരുത്തപ്പെടുന്നില്ല. പുതുക്കി വീണ്ടും ശ്രമിക്കുക.',
  LISTING_NOT_EDITABLE: '{{status}} അവസ്ഥയിലുള്ളതിനാൽ {{publicCode}} എന്ന പരസ്യം തിരുത്താൻ കഴിയില്ല.',
  INVALID_STATE_TRANSITION: '{{resource}} {{fromStatus}} അവസ്ഥയിൽ നിന്ന് {{toStatus}} അവസ്ഥയിലേക്ക് മാറ്റാനാകില്ല.',
  OFFER_NOT_ALLOWED: '{{listingTitle}} എന്ന പരസ്യത്തിൽ ഓഫർ നൽകാനാകില്ല: {{reason}}.',
  APPROVAL_REQUIRED: 'തുടരുന്നതിന് ഏജന്റ് ആക്ഷൻ ഇൻബോക്സിൽ "{{actionLabel}}" അംഗീകരിക്കുക.',
  PAYLOAD_TOO_LARGE: 'ഫയൽ വലുപ്പം പരമാവധി പരിധിയായ {{maxSizeMb}} MB-നേക്കാൾ കൂടുതലാണ്.',
  UNSUPPORTED_MEDIA_TYPE: '"{{mimeType}}" ഫോർമാറ്റ് പിന്തുണയ്ക്കുന്നില്ല. JPEG, PNG, WebP, MP4 എന്നിവ ഉപയോഗിക്കുക.',
  RATE_LIMITED: 'വളരെയധികം അഭ്യർത്ഥനകൾ. ദയവായി {{retryAfterSec}} സെക്കൻഡിന് ശേഷം വീണ്ടും ശ്രമിക്കുക.',
  QUOTA_EXCEEDED: '{{quotaName}} വിഭാഗത്തിൽ അനുവദിച്ച {{limit}} എന്ന പരിധി പൂർത്തിയായി.',
  OTP_INVALID: 'തെറ്റായ ഒടിപി കോഡ്. ഇനി {{remainingAttempts}} ശ്രമങ്ങൾ കൂടി ബാക്കിയുണ്ട്.',
  OTP_EXPIRED: '{{ttlMinutes}} മിനിറ്റിന് ശേഷം ഒടിപി കാലാവധി കഴിഞ്ഞു. പുതിയ കോഡ് ആവശ്യപ്പെടുക.',
  OTP_TOO_MANY_ATTEMPTS: 'ഒടിപി ശ്രമങ്ങളുടെ പരിധി കഴിഞ്ഞു. {{retryAfterSec}} സെക്കൻഡിന് ശേഷം വീണ്ടും ശ്രമിക്കുക.',
  UPSTREAM_UNAVAILABLE: '{{serviceName}} താൽക്കാലികമായി ലഭ്യമല്ല. അല്പസമയം കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കുക.',
  INTERNAL_ERROR: 'സാങ്കേതിക തകരാർ സംഭവിച്ചു (റഫറൻസ്: {{requestId}}). ദയവായി വീണ്ടും ശ്രമിക്കുക.',
});

