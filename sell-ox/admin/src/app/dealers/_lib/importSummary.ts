import type {
  DealerImportDto,
  DealerImportOutcome,
  DealerImportPreviewDto,
  DealerImportRowResult,
} from '@sellox/contracts';
import { OUTCOMES, countLabel } from './labels';

type Counts = Partial<Record<DealerImportOutcome, number>>;

/** Rows to fix first, then rows with something to check, then the rest in sheet order. */
export function sortResults(
  rows: DealerImportPreviewDto['rows'],
): readonly DealerImportRowResult[] {
  const rank = (row: DealerImportRowResult) =>
    OUTCOMES.indexOf(row.outcome) + (row.messages.length > 0 ? 0 : OUTCOMES.length);
  return [...rows].sort((a, b) => rank(a) - rank(b) || a.rowNumber - b.rowNumber);
}

/** Text of the import button, or null when the sheet would change nothing. */
export function importAction(counts: Counts): string | null {
  const added = counts.NEW ?? 0;
  const filled = counts.UPDATE ?? 0;
  if (added === 0 && filled === 0) {
    return null;
  }
  if (filled === 0) {
    return `Import ${countLabel(added, 'dealer')}`;
  }
  return added === 0
    ? `Fill blanks for ${countLabel(filled, 'dealer')}`
    : `Import ${countLabel(added, 'dealer')}, fill blanks for ${filled.toLocaleString('en-IN')}`;
}

export function describeImport(
  result: Pick<DealerImportDto, 'createdCount' | 'updatedCount' | 'skippedCount'>,
): string {
  return [
    `${result.createdCount.toLocaleString('en-IN')} added`,
    result.updatedCount > 0 ? `${result.updatedCount.toLocaleString('en-IN')} filled in` : null,
    result.skippedCount > 0 ? `${result.skippedCount.toLocaleString('en-IN')} skipped` : null,
  ]
    .filter(Boolean)
    .join(', ');
}
