import { useEffect, useState } from 'react';
import { ROOMS, ROOM_ORDER } from '../../shared/content.js';
import { faDigits, formatTime } from '../lib/format.js';

function useNow(active, offsetRef) {
  const read = () => Date.now() + (offsetRef?.current || 0);
  const [now, setNow] = useState(read);
  useEffect(() => {
    setNow(read());
    if (!active) return undefined;
    const id = setInterval(() => setNow(read()), 500);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, offsetRef]);
  return now;
}

function rankBadge(rank) {
  if (rank === 1) return '🥇';
  if (rank === 2) return '🥈';
  if (rank === 3) return '🥉';
  return faDigits(rank);
}

export default function Scoreboard({ lobby, nowOffsetRef, highlightTeamId = null }) {
  const playing = (lobby?.teams || [])
    .filter((t) => t.status === 'playing')
    .sort((a, b) => b.room - a.room || (a.startAt || 0) - (b.startAt || 0));
  const results = lobby?.results || [];
  const now = useNow(playing.length > 0, nowOffsetRef);

  return (
    <section className="scoreboard">
      <div className="score-col card">
        <h3 className="score-title">🏁 در حال رقابت</h3>
        {playing.length === 0 ? (
          <p className="empty-note">هنوز تیمی بازی را شروع نکرده است.</p>
        ) : (
          <ul className="score-list">
            {playing.map((t) => {
              const elapsed = Math.max(0, now - (t.startAt || now));
              return (
                <li key={t.id} className={`score-row ${t.id === highlightTeamId ? 'is-me' : ''}`}>
                  <div className="score-main">
                    <span className="score-name">{t.name}</span>
                    <span className="score-time" dir="ltr">
                      {formatTime(elapsed)}
                    </span>
                  </div>
                  <div className="mini-rooms" aria-label={`اتاق ${faDigits(t.room)} از ۴`}>
                    {ROOM_ORDER.map((r) => {
                      const state = r < t.room ? 'done' : r === t.room ? 'current' : 'todo';
                      return (
                        <span key={r} className={`mini-room ${state}`} title={ROOMS[r].name}>
                          <span aria-hidden="true">{ROOMS[r].icon}</span>
                        </span>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="score-col card">
        <h3 className="score-title">🏆 تالار افتخارات</h3>
        {results.length === 0 ? (
          <p className="empty-note">هنوز تیمی فرار نکرده؛ اولین نفر باش!</p>
        ) : (
          <ul className="score-list">
            {results.map((r, index) => {
              const rank = index + 1;
              return (
                <li
                  key={r.teamId}
                  className={`score-row result-row ${rank <= 3 ? `rank-${rank}` : ''} ${r.teamId === highlightTeamId ? 'is-me' : ''}`}
                >
                  <div className="score-main">
                    <span className="rank-badge">{rankBadge(rank)}</span>
                    <span className="score-name">{r.name}</span>
                  </div>
                  <span className="score-time result-time" dir="ltr">
                    {formatTime(r.elapsedMs)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
