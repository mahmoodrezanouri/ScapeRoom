import { useEffect, useRef, useState } from 'react';
import { ROOMS, ROOM2_CLUES, ROOM2_SWITCHES } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';
import RoomScene from './Scene.jsx';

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
    <RoomScene
      room={2}
      icon={ROOM.icon}
      name={ROOM.name}
      goal={ROOM.goal}
      intro={ROOM.intro}
      img="/rooms/room2.jpg"
      seed={2}
      dust={18}
      className={flash === 'bad' ? 'flash-bad' : ''}
    >
      <div className="r2-stage">
        <section className={`r2-breaker switch-panel ${shake ? 'shake' : ''}`} aria-label="پنل کلیدهای برق">
          <div className="breaker-head">
            <span className="breaker-bolt" aria-hidden="true">
              ⚡
            </span>
            <div>
              <h3 className="panel-title">پنل کلیدهای برق</h3>
              <p className="breaker-sub">پنل برق کتابخانه — با احتیاط</p>
            </div>
          </div>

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

        <section className="r2-clues clue-panel" aria-label="یادداشت کنار پنل">
          <div className="paper-sheet r2-paper">
            <span className="paper-tape" aria-hidden="true" />
            <h3 className="section-title">📝 یادداشت کنار پنل</h3>
            <ol className="clue-list">
              {ROOM2_CLUES.map((clue, i) => (
                <li key={i} className="clue-note">
                  <span className="clue-num">{faDigits(i + 1)}</span>
                  <span>{clue}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="hint-box">
            <strong>💡 راهنما:</strong> {ROOM.hint}
          </div>
        </section>
      </div>
    </RoomScene>
  );
}
