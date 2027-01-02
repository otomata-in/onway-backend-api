import type {
  DealerActivityDto,
  DealerActivityKind,
  DealerCatalogStatus,
  DealerContactKind,
  DealerImportOutcome,
  DealerStage,
} from '@sellox/contracts';

/** In the order they are shown everywhere. */
export const STAGES: readonly DealerStage[] = [
  'DISCOVERED',
  'NO_ANSWER',
  'CONTACTED',
  'CALLBACK_WAITING',
  'IN_PROGRESS',
  'CONSENTED',
  'LIVE_SYNCING',
  'REJECTED',
  'WRONG_NUMBER',
];

export const STAGE_LABELS: Record<DealerStage, string> = {
  DISCOVERED: 'New',
  NO_ANSWER: 'Not connected',
  CONTACTED: 'Called',
  CALLBACK_WAITING: 'Callback waiting',
  IN_PROGRESS: 'In progress',
  CONSENTED: 'Deal done',
  LIVE_SYNCING: 'Live on Sell-Ox',
  REJECTED: 'Not interested',
  WRONG_NUMBER: 'Wrong number',
};

export const CATALOG_STATUSES: readonly DealerCatalogStatus[] = ['NOT_ASKED', 'ASKED', 'RECEIVED'];

export const CATALOG_LABELS: Record<DealerCatalogStatus, string> = {
  NOT_ASKED: 'Not asked',
  ASKED: 'Asked',
  RECEIVED: 'Received',
};

export const CONTACT_KINDS: readonly DealerContactKind[] = [
  'CALL',
  'WHATSAPP',
  'EMAIL',
  'VISIT',
  'NOTE',
];

export const CONTACT_KIND_LABELS: Record<DealerContactKind, string> = {
  CALL: 'Call',
  WHATSAPP: 'WhatsApp',
  EMAIL: 'Email',
  VISIT: 'Visit',
  NOTE: 'Note',
};

/**
 * The results a person can pick after a contact. "New" is not a result, and "Live on Sell-Ox" is
 * only offered to keep a dealer who is already live as they are.
 */
export function resultStages(current: DealerStage): readonly DealerStage[] {
  return STAGES.filter(
    (stage) => stage !== 'DISCOVERED' && (stage !== 'LIVE_SYNCING' || current === 'LIVE_SYNCING'),
  );
}

export const OUTCOME_LABELS: Record<DealerImportOutcome, string> = {
  INVALID: 'Needs fixing',
  DUPLICATE: 'Repeated in sheet',
  NEW: 'New',
  UPDATE: 'Will fill blanks',
  SAME: 'Already there',
};

/** Problems first. */
export const OUTCOMES: readonly DealerImportOutcome[] = [
  'INVALID',
  'DUPLICATE',
  'NEW',
  'UPDATE',
  'SAME',
];

const ACTIVITY_TEXT: Record<DealerActivityKind, string> = {
  CALL: 'called',
  WHATSAPP: 'sent a WhatsApp message',
  EMAIL: 'sent an email',
  VISIT: 'visited',
  NOTE: 'added a note',
  CREATED: 'added this dealer',
  IMPORTED: 'imported this dealer from a sheet',
  EDITED: 'edited the details',
  ASSIGNED: 'changed who is assigned',
  FILE_ADDED: 'added a file or link',
  FILE_REMOVED: 'removed a file or link',
};

export function describeActivity(
  activity: Pick<DealerActivityDto, 'kind' | 'fromStage' | 'toStage' | 'note' | 'actorName'>,
): string {
  const { kind, fromStage, toStage, note, actorName } = activity;
  const changed = toStage !== null && fromStage !== null && toStage !== fromStage;
  if (kind === 'NOTE' && !note && changed) {
    return `${actorName} changed the status from ${STAGE_LABELS[fromStage]} to ${STAGE_LABELS[toStage]}.`;
  }
  const first = `${actorName} ${ACTIVITY_TEXT[kind]}.`;
  return changed
    ? `${first} Status changed from ${STAGE_LABELS[fromStage]} to ${STAGE_LABELS[toStage]}.`
    : first;
}

export function countLabel(count: number, one: string, many = `${one}s`): string {
  return `${count.toLocaleString('en-IN')} ${count === 1 ? one : many}`;
}
