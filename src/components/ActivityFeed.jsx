import { formatClock } from '../lib/format.js';

export default function ActivityFeed({ feed }) {
  const items = (feed || []).slice().reverse();
  return (
    <section className="card feed-card">
      <h3 className="side-title">📜 رویدادهای تیم</h3>
      {items.length === 0 ? (
        <p className="empty-note">هنوز رویدادی ثبت نشده است.</p>
      ) : (
        <ul className="feed-list">
          {items.map((ev) => (
            <li key={ev.id} className={`feed-item tone-${ev.tone || 'info'} feed-${ev.kind || 'info'}`}>
              <span className="feed-time">{formatClock(ev.at)}</span>
              <span className="feed-text">{ev.text}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
