import type { ListingImportEventDto } from '@sellox/contracts';
import { describeEvent, formatIst } from '../importsModel';
import { card, heading2, muted, stack } from '../importsStyles';

const SHOWN = 20;

export function HistoryList({
  events,
}: {
  readonly events: readonly ListingImportEventDto[];
}) {
  const latest = [...events]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, SHOWN);
  return (
    <section aria-labelledby="history-heading" style={{ ...card, ...stack(10) }}>
      <h2 id="history-heading" style={heading2}>
        History
      </h2>
      {latest.length === 0 ? <p style={muted}>Nothing has happened yet.</p> : null}
      <ol style={{ margin: 0, padding: 0, listStyle: 'none', ...stack(8) }}>
        {latest.map((event) => (
          <li key={event.id} style={{ fontSize: '13px' }}>
            {describeEvent(event)}
            <span style={{ ...muted, marginLeft: '8px', fontSize: '12px' }}>
              {event.actorName ?? 'Unknown staff member'},{' '}
              {formatIst(event.createdAt)}
            </span>
          </li>
        ))}
      </ol>
      {events.length > SHOWN ? (
        <p style={muted}>Showing the latest {SHOWN}.</p>
      ) : null}
    </section>
  );
}
