import type { DealerFacetsDto, DealerStage } from '@sellox/contracts';
import { STAGES, STAGE_LABELS } from '../_lib/labels';

export function StatusFilter({
  facets,
  value,
  onChange,
}: {
  readonly facets: DealerFacetsDto | null;
  readonly value: DealerStage | undefined;
  readonly onChange: (stage: DealerStage | undefined) => void;
}) {
  const counts = facets?.stages;
  const all = counts ? Object.values(counts).reduce((sum, count) => sum + count, 0) : null;
  const chips = [
    { stage: undefined, label: 'All', count: all },
    ...STAGES.map((stage) => ({
      stage,
      label: STAGE_LABELS[stage],
      count: counts ? (counts[stage] ?? 0) : null,
    })),
  ];
  return (
    <div className="dl-statuses" role="group" aria-label="Status">
      {chips.map(({ stage, label, count }) => (
        <button
          key={label}
          type="button"
          className={`dl-status-chip dl-pill-${(stage ?? 'all').toLowerCase()}`}
          aria-pressed={value === stage}
          onClick={() => onChange(stage)}
        >
          {label}
          <b>{count === null ? '-' : count.toLocaleString('en-IN')}</b>
        </button>
      ))}
    </div>
  );
}
