import { useEffect, useRef, useState } from 'react';
import { ROOMS, ROOM2_CLUES, ROOM2_SWITCHES } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';

const ROOM = ROOMS[2];

export default function Room2({ team, send, lastEvent }) {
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
    if (ev.kind === 'r2-wrong') {
      setShake(true);
      setFlash('bad');
      timers.current.push(setTimeout(() => setShake(false), 650));
      timers.current.push(setTimeout(() => setFlash(null), 950));
    }
  }, [lastEvent]);

  const { switches, attempts } = team.run.room2;
  const onCount = ROOM2_SWITCHES.filter((s) => switches[s.id]).length;

  return (
    <div className={`room room2 room-in ${flash === 'bad' ? 'flash-bad' : ''}`}>
      <header className="room-head">
        <div className="room-head-icon" aria-hidden="true">
          {ROOM.icon}
        </div>
        <div>
          <div className="room-step">
            اتاق {faDigits(2)} از {faDigits(4)}
          </div>
          <h2 className="room-title">{ROOM.name}</h2>
          <p className="room-goal">🎯 {ROOM.goal}</p>
        </div>
      </header>
      <p className="room-intro">{ROOM.intro}</p>

      <div className="room2-layout">
        <section className={`switch-panel card ${shake ? 'shake' : ''}`}>
          <h3 className="panel-title">⚡ پنل کلیدهای برق</h3>

          <div className="switches">
            {ROOM2_SWITCHES.map((sw) => {
              const on = Boolean(switches[sw.id]);
              return (
                <button
                  key={sw.id}
                  type="button"
                  role="switch"
                  aria-checked={on}
                  className={`switch-row ${on ? 'on' : ''}`}
                  style={{ '--sw': sw.color }}
                  onClick={() => send({ type: 'room2:toggle', color: sw.id })}
                >
                  <span className="switch-name">
                    <span className="switch-dot" aria-hidden="true" />
                    کلید {sw.name}
                  </span>
                  <span className="switch-track" aria-hidden="true">
                    <span className="switch-knob" />
                  </span>
                  <span className="switch-state">{on ? 'روشن' : 'خاموش'}</span>
                </button>
              );
            })}
          </div>

          <div className="panel-status">
            <span>
              کلیدهای روشن: <strong>{faDigits(onCount)}</strong> از {faDigits(ROOM2_SWITCHES.length)}
            </span>
            {attempts > 0 && (
              <span>
                تلاش‌های ناموفق: <strong>{faDigits(attempts)}</strong>
              </span>
            )}
          </div>

          <button
            type="button"
            className="btn primary block"
            onClick={() => send({ type: 'room2:test' })}
          >
            🔓 آزمایش ترکیب و باز کردن قفسه
          </button>
          <p className="keyboard-hint">هر عضو تیم می‌تواند کلیدها را روشن و خاموش کند؛ تغییرات برای همه ثبت می‌شود.</p>
        </section>

        <section className="clue-panel">
          <h3 className="section-title">📝 یادداشت کنار پنل</h3>
          <ol className="clue-list">
            {ROOM2_CLUES.map((clue, i) => (
              <li
                key={i}
                className="clue-note"
                style={{ '--tilt': `${i % 2 === 0 ? '-0.5deg' : '0.5deg'}` }}
              >
                <span className="clue-num">{faDigits(i + 1)}</span>
                <span>{clue}</span>
              </li>
            ))}
          </ol>
          <div className="hint-box">
            <strong>💡 راهنما:</strong> {ROOM.hint}
          </div>
        </section>
      </div>
    </div>
  );
}
