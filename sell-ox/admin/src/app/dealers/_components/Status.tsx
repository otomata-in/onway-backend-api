import type { DealerCatalogStatus, DealerDto, DealerStage } from '@sellox/contracts';
import { CATALOG_LABELS, STAGE_LABELS, countLabel } from '../_lib/labels';
import { formatWhen, isPast } from '../_lib/time';

export function StatusPill({ stage }: { readonly stage: DealerStage }) {
  return <span className={`dl-pill dl-pill-${stage.toLowerCase()}`}>{STAGE_LABELS[stage]}</span>;
}

export function CatalogStatus({
  status,
  fileCount,
}: {
  readonly status: DealerCatalogStatus;
  readonly fileCount: number;
}) {
  return (
    <span className={`dl-catalog dl-catalog-${status.toLowerCase()}`}>
      {CATALOG_LABELS[status]}
      {fileCount > 0 ? <small>{countLabel(fileCount, 'file')}</small> : null}
    </span>
  );
}

export function CallbackTime({ callbackAt }: Pick<DealerDto, 'callbackAt'>) {
  if (!callbackAt) {
    return null;
  }
  const overdue = isPast(callbackAt);
  return (
    <span className={overdue ? 'dl-callback dl-overdue' : 'dl-callback'}>
      {overdue ? 'Overdue: ' : 'Call back: '}
      {formatWhen(callbackAt)}
    </span>
  );
}
