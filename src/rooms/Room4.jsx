import { useEffect, useRef, useState } from 'react';
import { ROOMS, ROOM4_BUTTON_ORDER, ROOM4_ELEMENTS, ROOM4_POEM } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';

const ROOM = ROOMS[4];
const BY_ID = Object.fromEntries(ROOM4_ELEMENTS.map((e) => [e.id, e]));

export default function Room4({ team, send, lastEvent }) {
  const [shake, setShake] = useState(false);
  const [flash, setFlash] = useState(null);
  const seenEvent = useRef(lastEvent?.id ?? 0);
  const timers = useRef([]);

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
    },
    []
  );

  useEffect(() => {
    const ev = lastEvent;
    if (!ev || ev.id === seenEvent.current) return;
    seenEvent.current = ev.id;
    if (ev.kind === 'r4-wrong') {
      setShake(true);
      setFlash('bad');
      timers.current.push(setTimeout(() => setShake(false), 650));
      timers.current.push(setTimeout(() => setFlash(null), 950));
    }
  }, [lastEvent]);

  const { progress, attempts } = team.run.room4;

  return (
    <div className={`room room4 room-in ${flash === 'bad' ? 'flash-bad' : ''}`}>
      <header className="room-head">
        <div className="room-head-icon" aria-hidden="true">
          {ROOM.icon}
        </div>
        <div>
          <div className="room-step">
            اتاق {faDigits(4)} از {faDigits(4)}
          </div>
          <h2 className="room-title">{ROOM.name}</h2>
          <p className="room-goal">🎯 {ROOM.goal}</p>
        </div>
      </header>
      <p className="room-intro">{ROOM.intro}</p>

      <div className="room4-layout">
        <section className={`exit-door-wrap card ${shake ? 'shake' : ''}`}>
          <div className="exit-door">
            <div className="exit-sign">🚪 خروج</div>
            <div className="exit-slots">
              {Array.from({ length: 5 }).map((_, i) => {
                const id = progress[i];
                const isNewest = id && i === progress.length - 1;
                return (
                  <div key={i} className={`exit-slot ${id ? 'filled' : ''} ${isNewest ? 'newest' : ''}`}>
                    {id ? (
                      <span aria-label={BY_ID[id].name}>{BY_ID[id].icon}</span>
                    ) : (
                      <span className="slot-num">{faDigits(i + 1)}</span>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="door-knob" aria-hidden="true" />
          </div>

          <div className="progress-caption">
            {progress.length === 0
              ? 'هنوز نشانی لمس نشده است.'
              : `${progress.map((id) => BY_ID[id].name).join(' ← ')}`}
          </div>
          {attempts > 0 && (
            <div className="attempts-note">تلاش‌های ناموفق: {faDigits(attempts)}</div>
          )}
        </section>

        <section className="room4-side">
          <div className="poem-card card">
            <h3 className="section-title">📜 شعر روی در</h3>
            {ROOM4_POEM.map((line, i) => (
              <p key={i} className="poem-line">
                {line}
              </p>
            ))}
          </div>

          <div className="element-pad card">
            <h3 className="section-title">✋ نشان‌ها را به ترتیب لمس کن</h3>
            <div className="element-grid">
              {ROOM4_BUTTON_ORDER.map((id) => {
                const el = BY_ID[id];
                const used = progress.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    className={`element-btn ${used ? 'used' : ''}`}
                    disabled={used}
                    onClick={() => send({ type: 'room4:press', symbol: id })}
                  >
                    <span className="element-icon" aria-hidden="true">
                      {el.icon}
                    </span>
                    <span className="element-name">{el.name}</span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              className="btn ghost small"
              disabled={progress.length === 0}
              onClick={() => send({ type: 'room4:clear' })}
            >
              ↺ پاک کردن انتخاب‌ها
            </button>
          </div>

          <div className="hint-box">
            <strong>💡 راهنما:</strong> {ROOM.hint}
          </div>
        </section>
      </div>
    </div>
  );
}
