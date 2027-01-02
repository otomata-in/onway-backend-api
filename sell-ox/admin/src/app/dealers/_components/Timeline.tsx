import type { DealerActivityDto } from '@sellox/contracts';
import { describeActivity } from '../_lib/labels';
import { formatWhen } from '../_lib/time';

export function Timeline({ activities }: { readonly activities: readonly DealerActivityDto[] }) {
  const newestFirst = [...activities].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <section className="dl-card dl-history" aria-labelledby="dl-history-heading">
      <h2 id="dl-history-heading">History</h2>
      {newestFirst.length === 0 ? (
        <p className="dl-muted">Nothing yet.</p>
      ) : (
        <ol className="dl-timeline">
          {newestFirst.map((activity) => (
            <li key={activity.id}>
              <p>{describeActivity(activity)}</p>
              {activity.note ? <blockquote>{activity.note}</blockquote> : null}
              <time dateTime={activity.createdAt}>{formatWhen(activity.createdAt)}</time>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
