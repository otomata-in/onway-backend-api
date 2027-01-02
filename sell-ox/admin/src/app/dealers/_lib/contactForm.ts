import type {
  DealerCatalogStatus,
  DealerContactKind,
  DealerDto,
  DealerStage,
  LogDealerContactBody,
} from '@sellox/contracts';
import { isPast, istInputToIso, toIstInput } from './time';

export interface ContactDraft {
  readonly kind: DealerContactKind;
  /** Null until the person picks a result. */
  readonly stage: DealerStage | null;
  /** Null until the person changes it. */
  readonly catalogStatus: DealerCatalogStatus | null;
  /** India time, as in `<input type="datetime-local">`. Null until the person changes it. */
  readonly callbackAt: string | null;
  readonly note: string;
}

export const EMPTY_CONTACT: ContactDraft = {
  kind: 'CALL',
  stage: null,
  catalogStatus: null,
  callbackAt: null,
  note: '',
};

/** Starts from a callback that is still to come; a missed one has to be chosen again. */
export function shownCallback(
  draft: ContactDraft,
  dealer: Pick<DealerDto, 'callbackAt'>,
  nowMs: number = Date.now(),
): string {
  if (draft.callbackAt !== null) {
    return draft.callbackAt;
  }
  return dealer.callbackAt && !isPast(dealer.callbackAt, nowMs)
    ? toIstInput(Date.parse(dealer.callbackAt))
    : '';
}

export function buildContactBody(
  draft: ContactDraft,
  dealer: Pick<DealerDto, 'stage' | 'catalogStatus' | 'callbackAt' | 'version'>,
  nowMs: number = Date.now(),
): { readonly body: LogDealerContactBody } | { readonly error: string } {
  const stage = draft.stage ?? undefined;
  const note = draft.note.trim() || undefined;
  const catalogStatus =
    draft.catalogStatus && draft.catalogStatus !== dealer.catalogStatus
      ? draft.catalogStatus
      : undefined;

  if (draft.kind === 'CALL' && !stage && dealer.stage !== 'LIVE_SYNCING') {
    return { error: 'Choose what happened.' };
  }
  if (draft.kind === 'NOTE' && !stage && !catalogStatus && !note) {
    return { error: 'Write a note or choose what happened.' };
  }

  let callbackAt: string | null | undefined;
  if (stage === 'CALLBACK_WAITING') {
    const shown = shownCallback(draft, dealer, nowMs);
    callbackAt = shown ? istInputToIso(shown) : null;
    if (shown && (!callbackAt || Date.parse(callbackAt) <= nowMs)) {
      return { error: 'Choose a callback time that is still to come.' };
    }
  }

  return { body: { kind: draft.kind, stage, catalogStatus, callbackAt, note, version: dealer.version } };
}

/** What to record after a WhatsApp invite. It never moves a dealer backwards. */
export function buildInviteLog(
  dealer: Pick<DealerDto, 'stage' | 'catalogStatus' | 'version'>,
): LogDealerContactBody {
  return {
    kind: 'WHATSAPP',
    stage: dealer.stage === 'DISCOVERED' ? 'CONTACTED' : undefined,
    catalogStatus: dealer.catalogStatus === 'NOT_ASKED' ? 'ASKED' : undefined,
    version: dealer.version,
  };
}
