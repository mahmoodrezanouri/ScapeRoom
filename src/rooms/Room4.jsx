import { useEffect, useRef, useState } from 'react';
import { ROOMS, ROOM4_BUTTON_ORDER, ROOM4_ELEMENTS, ROOM4_POEM } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';
import RoomScene from './Scene.jsx';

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
    <RoomScene
      room={4}
      icon={ROOM.icon}
      name={ROOM.name}
      goal={ROOM.goal}
      intro={ROOM.intro}
      img="/rooms/room4.jpg"
      seed={4}
      dust={16}
      className={flash === 'bad' ? 'flash-bad' : ''}
    >
      <div className="r4-stage">
        <section className={`r4-door-wrap exit-door-wrap ${shake ? 'shake' : ''}`} aria-label="دروازهٔ خروج">
          <div className="exit-door">
            <span className="exit-door-runes" aria-hidden="true">
              ✦ ✦ ✦
            </span>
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
            <span className="door-knob" aria-hidden="true" />
            <span className="exit-door-glow" aria-hidden="true" />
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

        <section className="room4-side r4-side">
          <div className="poem-card paper-sheet r4-poem">
            <span className="paper-tape" aria-hidden="true" />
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
    </RoomScene>
  );
}
