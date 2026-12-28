import type { Logger } from '@sellox/config';
import {
  type ChatRiskScanJobPayload,
  ChatRiskScanJobPayloadSchema,
  type Language,
  type NotificationPushJobPayload,
  type RiskLevel,
  type RiskSignalType,
  RT_SERVER_EVENTS,
} from '@sellox/contracts/core';
import {
  type DetectedChatRiskSignal,
  type IntelligenceProvider,
  scanChatScamSignals,
} from '@sellox/intelligence';
import type { RealtimeSocketEmitter } from '../lib/socket-emitter.js';

/** Default aggregate score threshold (`0..100`) triggering a `SYSTEM` warning + `SAFETY_ALERT`. */
export const CHAT_RISK_WARNING_THRESHOLD = 60 as const;

/** Distinct conversations started by one sender inside the velocity window triggering `MASS_MESSAGING`. */
export const MASS_MESSAGING_VELOCITY_THRESHOLD = 5 as const;

/** Velocity lookback window in minutes for `MASS_MESSAGING` detection. */
export const MASS_MESSAGING_WINDOW_MINUTES = 15 as const;

export interface ChatMessageForRiskScanRecord {
  readonly id: string;
  readonly conversationId: string;
  readonly senderId: string | null;
  readonly recipientId: string;
  readonly recipientLanguage: Language;
  readonly senderRole: 'BUYER' | 'SELLER';
  readonly type: string;
  readonly body: string | null;
  readonly deletedAt: Date | null;
  readonly listingId: string;
  readonly listingCategoryKey: string;
  readonly listingPriceInr: number;
  readonly recentContextBodies: readonly string[];
  readonly senderRecentConversationCount: number;
}

export interface ChatRiskSignalCreateInput {
  readonly messageId: string;
  readonly conversationId: string;
  readonly listingId: string;
  readonly userId: string;
  readonly signalType: RiskSignalType;
  readonly riskLevel: RiskLevel;
  readonly score: number;
  readonly details: Record<string, unknown>;
}

export interface SystemWarningMessageRecord {
  readonly id: string;
  readonly conversationId: string;
  readonly body: string;
  readonly createdAt: Date;
}

export interface ChatRiskScanRepository {
  getMessageForRiskScan(messageId: string): Promise<ChatMessageForRiskScanRecord | null>;
  createRiskSignal(input: ChatRiskSignalCreateInput): Promise<{ readonly id: string }>;
  updateMessageRiskFlags(params: {
    readonly messageId: string;
    readonly riskFlags: readonly RiskSignalType[];
  }): Promise<void>;
  createSystemWarningMessage(params: {
    readonly conversationId: string;
    readonly body: string;
    readonly riskFlags: readonly RiskSignalType[];
    readonly payloadJson: Record<string, unknown>;
  }): Promise<SystemWarningMessageRecord>;
  createSafetyAlertNotification(params: {
    readonly userId: string;
    readonly title: string;
    readonly body: string;
    readonly titleEn?: string;
    readonly titleMl?: string;
    readonly bodyEn?: string;
    readonly bodyMl?: string;
    readonly deepLink: string;
    readonly dataJson: Record<string, unknown>;
  }): Promise<{ readonly id: string; readonly createdAt: Date }>;
}

export interface ChatRiskScanDeps {
  readonly repo: ChatRiskScanRepository;
  readonly intelligence?: Pick<IntelligenceProvider, 'scoreChatRisk'>;
  readonly socketEmitter?: RealtimeSocketEmitter;
  readonly enqueuePush?: (payload: NotificationPushJobPayload) => Promise<void>;
  readonly logger?: Logger;
  readonly now?: () => Date;
  readonly riskThreshold?: number;
  readonly massMessagingThreshold?: number;
}

export interface ChatRiskScanResult {
  readonly messageId: string;
  readonly conversationId: string;
  readonly skipped: boolean;
  readonly signalsDetected: readonly RiskSignalType[];
  readonly aggregateRiskScore: number;
  readonly riskLevel: RiskLevel;
  readonly warningMessageCreated: boolean;
  readonly safetyAlertCreated: boolean;
  readonly pushEnqueued: boolean;
}

interface BilingualCopy {
  readonly en: string;
  readonly ml: string;
}

const WARNING_COPY_BY_SIGNAL: Readonly<Record<string, BilingualCopy>> = {
  CHAT_OTP_REQUEST: {
    en: 'Safety tip: Never share SMS OTPs, verification codes, or remote-access apps (AnyDesk/TeamViewer) in chat.',
    ml: 'സുരക്ഷാ മുന്നറിയിപ്പ്: OTP, വെരിഫിക്കേഷൻ കോഡുകൾ, AnyDesk പോലുള്ള ആപ്പുകൾ എന്നിവ ഒരിക്കലും പങ്കുവെക്കരുത്.',
  },
  CHAT_PAYMENT_QR: {
    en: 'Safety tip: You never need to scan a QR code or enter your UPI PIN to receive money.',
    ml: 'സുരക്ഷാ മുന്നറിയിപ്പ്: പണം ലഭിക്കാൻ QR കോഡ് സ്കാൻ ചെയ്യാനോ UPI PIN നൽകാനോ ആവശ്യമില്ല.',
  },
  CHAT_ADVANCE_PAYMENT: {
    en: 'Safety tip: Avoid paying advance/token amounts or courier fees before inspecting the item in person.',
    ml: 'സുരക്ഷാ മുന്നറിയിപ്പ്: സാധനം നേരിട്ട് കണ്ടുറപ്പിക്കുന്നതിന് മുമ്പ് അഡ്വാൻസ് പണമോ കൊറിയർ ചാർജോ നൽകരുത്.',
  },
  CHAT_OFF_PLATFORM_LINK: {
    en: 'Safety tip: Keep conversations inside Sell-Ox and avoid opening unknown or shortened external links.',
    ml: 'സുരക്ഷാ മുന്നറിയിപ്പ്: സംഭാഷണങ്ങൾ Sell-Ox-ൽ തന്നെ തുടരുക. അപരിചിതമായ ലിങ്കുകളിൽ ക്ലിക്ക് ചെയ്യരുത്.',
  },
  MASS_MESSAGING: {
    en: 'Safety tip: This account sent similar messages rapidly. Stay cautious before sharing personal details or money.',
    ml: 'സുരക്ഷാ മുന്നറിയിപ്പ്: ഈ അക്കൗണ്ടിൽ നിന്ന് നിരവധി സന്ദേശങ്ങൾ അയച്ചിട്ടുണ്ട്. പണമോ വ്യക്തിവിവരങ്ങളോ നൽകുന്നതിൽ ജാഗ്രത പാലിക്കുക.',
  },
};

const SHORT_WARNING_BY_SIGNAL: Readonly<Record<string, BilingualCopy>> = {
  CHAT_OTP_REQUEST: {
    en: 'OTP or remote-access scam pattern detected',
    ml: 'OTP അല്ലെങ്കിൽ റിമോട്ട് ആപ്പ് തട്ടിപ്പ് സൂചന കണ്ടെത്തി',
  },
  CHAT_PAYMENT_QR: {
    en: 'Suspicious payment QR or UPI request detected',
    ml: 'സംശയാസ്പദമായ QR അല്ലെങ്കിൽ UPI അഭ്യർത്ഥന കണ്ടെത്തി',
  },
  CHAT_ADVANCE_PAYMENT: {
    en: 'Advance payment request detected',
    ml: 'മുൻകൂർ പണം ആവശ്യപ്പെട്ടതായി കണ്ടെത്തി',
  },
  CHAT_OFF_PLATFORM_LINK: {
    en: 'Suspicious external link detected',
    ml: 'സംശയാസ്പദമായ ബാഹ്യ ലിങ്ക് കണ്ടെത്തി',
  },
  MASS_MESSAGING: {
    en: 'Unusual mass-messaging activity detected',
    ml: 'അസാധാരണമായ സന്ദേശ പ്രവാഹം കണ്ടെത്തി',
  },
};

function computeCombinedRiskScore(scores: readonly number[]): {
  readonly aggregateRiskScore: number;
  readonly riskLevel: RiskLevel;
} {
  if (scores.length === 0) {
    return { aggregateRiskScore: 0, riskLevel: 'LOW' };
  }
  const sorted = [...scores].sort((a, b) => b - a);
  const max = sorted[0] ?? 0;
  let rest = 0;
  for (let i = 1; i < sorted.length; i += 1) {
    rest += sorted[i] ?? 0;
  }
  const aggregateRiskScore = Math.min(100, Math.round(max + 0.35 * rest));
  const riskLevel: RiskLevel =
    aggregateRiskScore >= 80 ? 'HIGH' : aggregateRiskScore >= 40 ? 'MEDIUM' : 'LOW';
  return { aggregateRiskScore, riskLevel };
}

function buildLocalizedSafetyBanner(
  primarySignal: RiskSignalType,
  language: Language,
): {
  readonly bannerText: string;
  readonly title: string;
  readonly bodyEn: string;
  readonly bodyMl: string;
  readonly warningShortEn: string;
  readonly warningShortMl: string;
} {
  const copy = WARNING_COPY_BY_SIGNAL[primarySignal] ?? WARNING_COPY_BY_SIGNAL.CHAT_ADVANCE_PAYMENT!;
  const shortCopy = SHORT_WARNING_BY_SIGNAL[primarySignal] ?? {
    en: 'Suspicious chat activity detected',
    ml: 'സംശയാസ്പദമായ ചാറ്റ് പ്രവർത്തനം കണ്ടെത്തി',
  };
  const bannerText = language === 'ml' ? copy.ml : copy.en;
  const title = language === 'ml' ? 'സുരക്ഷാ മുന്നറിയിപ്പ്' : 'Safety alert';
  return {
    bannerText,
    title,
    bodyEn: copy.en,
    bodyMl: copy.ml,
    warningShortEn: shortCopy.en,
    warningShortMl: shortCopy.ml,
  };
}

/**
 * BullMQ processor for `chat.risk_scan` (`P2-WRK-04`, `00 §10`, `04 §5.2`, `11 §6–7`).
 *
 * - Runs asynchronously after message delivery (NEVER blocks original message delivery).
 * - Combines deterministic bilingual (`en`/`ml`/Manglish + QR/UPI/advance/OTP/external links)
 *   classifier with optional `intelligence.scoreChatRisk` and `MASS_MESSAGING` velocity detection.
 * - When aggregate risk score trips `riskThreshold` (`60` default), appends a localized `SYSTEM`
 *   warning message (`message:new`) to the conversation and emits a `SAFETY_ALERT` notification
 *   + high-priority push job (`bypassQuietHours: true`) to the counterparty.
 */
export async function processChatRiskScanJob(
  rawPayload: ChatRiskScanJobPayload,
  deps: ChatRiskScanDeps,
): Promise<ChatRiskScanResult> {
  const payload = ChatRiskScanJobPayloadSchema.parse(rawPayload);
  const riskThreshold = deps.riskThreshold ?? CHAT_RISK_WARNING_THRESHOLD;
  const massMessagingThreshold = deps.massMessagingThreshold ?? MASS_MESSAGING_VELOCITY_THRESHOLD;

  const message = await deps.repo.getMessageForRiskScan(payload.messageId);
  if (
    !message ||
    message.deletedAt !== null ||
    message.type === 'SYSTEM' ||
    !message.senderId ||
    !message.body ||
    message.body.trim().length === 0
  ) {
    return {
      messageId: payload.messageId,
      conversationId: payload.conversationId,
      skipped: true,
      signalsDetected: [],
      aggregateRiskScore: 0,
      riskLevel: 'LOW',
      warningMessageCreated: false,
      safetyAlertCreated: false,
      pushEnqueued: false,
    };
  }

  // 1. Deterministic bilingual (`en`/`ml`/Manglish) pattern + URL scanner (< 2 ms)
  const deterministic = scanChatScamSignals({
    messageBody: message.body,
    listingCategoryKey: message.listingCategoryKey,
    recentContextBodies: message.recentContextBodies,
  });

  const mergedSignals = new Map<
    RiskSignalType,
    { readonly riskLevel: RiskLevel; readonly score: number; readonly rationale: string; readonly source: string }
  >();

  for (const sig of deterministic.detectedSignals) {
    mergedSignals.set(sig.signalType, {
      riskLevel: sig.riskLevel,
      score: sig.score,
      rationale: sig.rationale,
      source: 'rules',
    });
  }

  // 2. Optional AI classifier enrichment (non-blocking fallback to rules on error)
  if (deps.intelligence && !deterministic.isFalsePositiveSafeContext) {
    try {
      const aiResult = await deps.intelligence.scoreChatRisk({
        requestId: `chat_risk_scan:${message.id}`,
        messageBody: message.body,
        senderRole: message.senderRole,
        listingCategoryKey: message.listingCategoryKey,
        listingPriceInr: message.listingPriceInr,
        language: message.recipientLanguage,
        recentContextBodies: message.recentContextBodies,
      });

      if (!aiResult.isFalsePositiveSafeContext) {
        for (const sig of aiResult.detectedSignals as readonly DetectedChatRiskSignal[]) {
          const existing = mergedSignals.get(sig.signalType);
          if (!existing || sig.score > existing.score) {
            mergedSignals.set(sig.signalType, {
              riskLevel: sig.riskLevel,
              score: sig.score,
              rationale: sig.rationale,
              source: 'ai',
            });
          }
        }
      }
    } catch (err) {
      deps.logger?.warn(
        {
          messageId: message.id,
          errMessage: err instanceof Error ? err.message : String(err),
        },
        'chat.risk_scan AI classifier failed; falling back to deterministic scam rules',
      );
    }
  }

  // 3. Mass-messaging velocity signal
  if (message.senderRecentConversationCount >= massMessagingThreshold) {
    const score = message.senderRecentConversationCount >= 10 ? 85 : 70;
    const riskLevel: RiskLevel = score >= 80 ? 'HIGH' : 'MEDIUM';
    mergedSignals.set('MASS_MESSAGING', {
      riskLevel,
      score,
      rationale: `Sender contacted ${message.senderRecentConversationCount} distinct conversations in ${MASS_MESSAGING_WINDOW_MINUTES}m.`,
      source: 'velocity',
    });
  }

  const orderedEntries = Array.from(mergedSignals.entries()).sort(
    ([, a], [, b]) => b.score - a.score,
  );
  const signalsDetected = orderedEntries.map(([signalType]) => signalType);
  const { aggregateRiskScore, riskLevel } = computeCombinedRiskScore(
    orderedEntries.map(([, v]) => v.score),
  );

  for (const [signalType, meta] of orderedEntries) {
    await deps.repo.createRiskSignal({
      messageId: message.id,
      conversationId: message.conversationId,
      listingId: message.listingId,
      userId: message.senderId,
      signalType,
      riskLevel: meta.riskLevel,
      score: meta.score,
      details: {
        rationale: meta.rationale,
        source: meta.source,
        aggregateRiskScore,
      },
    });
  }

  if (signalsDetected.length > 0) {
    await deps.repo.updateMessageRiskFlags({
      messageId: message.id,
      riskFlags: signalsDetected,
    });
  }

  let warningMessageCreated = false;
  let safetyAlertCreated = false;
  let pushEnqueued = false;

  if (signalsDetected.length > 0 && aggregateRiskScore >= riskThreshold) {
    const primarySignal = signalsDetected[0]!;
    const localized = buildLocalizedSafetyBanner(primarySignal, message.recipientLanguage);

    const warningMsg = await deps.repo.createSystemWarningMessage({
      conversationId: message.conversationId,
      body: localized.bannerText,
      riskFlags: signalsDetected,
      payloadJson: {
        kind: 'SAFETY_WARNING',
        sourceMessageId: message.id,
        primarySignal,
        riskSignals: signalsDetected,
        bodyEn: localized.bodyEn,
        bodyMl: localized.bodyMl,
      },
    });
    warningMessageCreated = true;

    if (deps.socketEmitter) {
      deps.socketEmitter.emitToConversation(message.conversationId, RT_SERVER_EVENTS.MESSAGE_NEW, {
        conversationId: message.conversationId,
        message: {
          id: warningMsg.id,
          conversationId: message.conversationId,
          senderId: null,
          type: 'SYSTEM',
          body: warningMsg.body,
          riskWarnings: signalsDetected.map((signal) => ({
            signal,
            bannerText: localized.bannerText,
          })),
          createdAt: warningMsg.createdAt.toISOString(),
        },
      });
    }

    const deepLink = `sellox://deals/${message.conversationId}`;
    const alertNotif = await deps.repo.createSafetyAlertNotification({
      userId: message.recipientId,
      title: localized.title,
      body: localized.bannerText,
      titleEn: 'Safety alert',
      titleMl: 'സുരക്ഷാ മുന്നറിയിപ്പ്',
      bodyEn: localized.bodyEn,
      bodyMl: localized.bodyMl,
      deepLink,
      dataJson: {
        conversationId: message.conversationId,
        messageId: message.id,
        warningMessageId: warningMsg.id,
        signalsDetected,
        aggregateRiskScore,
        riskLevel,
        bodyEn: localized.bodyEn,
        bodyMl: localized.bodyMl,
      },
    });
    safetyAlertCreated = true;

    if (deps.socketEmitter) {
      deps.socketEmitter.emitToUser(message.recipientId, RT_SERVER_EVENTS.NOTIFICATION_NEW, {
        notification: {
          id: alertNotif.id,
          type: 'SAFETY_ALERT',
          title: localized.title,
          body: localized.bannerText,
          deepLink,
          createdAt: alertNotif.createdAt.toISOString(),
        },
      });
    }

    if (deps.enqueuePush) {
      await deps.enqueuePush({
        notificationId: alertNotif.id,
        userId: message.recipientId,
        type: 'SAFETY_ALERT',
        templateVars: {
          warningShort: localized.warningShortEn,
          warningShortMl: localized.warningShortMl,
          conversationId: message.conversationId,
          signal: primarySignal,
          riskLevel,
          score: aggregateRiskScore,
        },
        deepLink,
        collapseKey: `safety:${message.conversationId}`,
        bypassQuietHours: true,
      });
      pushEnqueued = true;
    }
  }

  deps.logger?.info(
    {
      messageId: message.id,
      conversationId: message.conversationId,
      signalsDetected,
      aggregateRiskScore,
      riskLevel,
      warningMessageCreated,
      safetyAlertCreated,
      pushEnqueued,
    },
    'Completed chat.risk_scan job',
  );

  return {
    messageId: message.id,
    conversationId: message.conversationId,
    skipped: false,
    signalsDetected,
    aggregateRiskScore,
    riskLevel,
    warningMessageCreated,
    safetyAlertCreated,
    pushEnqueued,
  };
}
