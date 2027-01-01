import { useCallback, useEffect, useRef, useState } from 'react';
import { ROOMS, ROOM4_BUTTON_ORDER, ROOM4_ELEMENTS, ROOM4_POEM } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';
import { Modal } from '../components/ui.jsx';
import SoundButton from '../components/SoundButton.jsx';
import Room3D from '../three/Room3D.jsx';

const ROOM = ROOMS[4];
const BY_ID = Object.fromEntries(ROOM4_ELEMENTS.map((e) => [e.id, e]));

export default function Room4({ team, send, lastEvent }) {
  const [shake, setShake] = useState(false);
  const [showPoem, setShowPoem] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const apiRef = useRef(null);
  const seenEvent = useRef(lastEvent?.id ?? 0);

  useEffect(() => {
    const ev = lastEvent;
    if (!ev || ev.id === seenEvent.current) return;
    seenEvent.current = ev.id;
    if (ev.kind === 'r4-wrong') {
      setShake(true);
      setTimeout(() => setShake(false), 650);
      apiRef.current?.shake(2);
    }
  }, [lastEvent]);

  const press = useCallback(
    (id) => {
      if ((team.run.room4.progress || []).includes(id)) return;
      send({ type: 'room4:press', symbol: id });
    },
    [send, team]
  );

  const clear = useCallback(() => {
    send({ type: 'room4:clear' });
  }, [send]);

  const openPoem = useCallback(() => {
    apiRef.current?.unlock();
    setShowPoem(true);
  }, []);

  const onAction = useCallback(
    (type, payload) => {
      if (type === 'element') press(payload);
      else if (type === 'poem') openPoem();
    },
    [press, openPoem]
  );

  useEffect(() => {
    window.__eh4 = { press, clear, openPoem };
    return () => {
      delete window.__eh4;
    };
  }, [press, clear, openPoem]);

  const { progress, attempts, solved } = team.run.room4;

  return (
    <div className={`r3d-room ${shake ? 'flash-bad-3d' : ''}`}>
      <Room3D room={4} state={{ progress, attempts, solved }} onAction={onAction} frozen={showPoem || showHelp} apiRef={apiRef}>
        <div className="r3d-hud-top">
          <div className="r3d-room-badge">
            <span className="r3d-room-icon" aria-hidden="true">{ROOM.icon}</span>
            <div>
              <div className="r3d-room-step">اتاق {faDigits(4)} از {faDigits(4)}</div>
              <strong className="r3d-room-name">{ROOM.name}</strong>
            </div>
          </div>
          <div className="r3d-hud-actions">
            <SoundButton room={4} />
            <button type="button" className="hud-btn" onClick={openPoem}>
              📜 شعر
            </button>
            <button
              type="button"
              className="hud-btn"
              disabled={progress.length === 0}
              onClick={clear}
              title="پاک کردن انتخاب‌ها"
            >
              ↺ پاک‌کردن
            </button>
            <button type="button" className="hud-btn" onClick={() => setShowHelp(true)}>
              ❔ راهنما
            </button>
          </div>
        </div>

        <div className="r3d-hud-chips">
          {progress.length > 0 && (
            <span className="hud-chip">
              {progress.map((id) => BY_ID[id].name).join(' ← ')}
            </span>
          )}
          {attempts > 0 && (
            <span className="hud-chip">تلاش‌های ناموفق: {faDigits(attempts)}</span>
          )}
          <span className="hud-chip chip-hint">
            ✋ پنج نشان روی سکوهای سنگی جلوی در را به ترتیب شعر لمس کن
          </span>
        </div>
      </Room3D>

      {showPoem && (
        <Modal
          onClose={() => setShowPoem(false)}
          title="شعر روی در"
          icon="📜"
          footer={
            <button type="button" className="btn primary" onClick={() => setShowPoem(false)}>
              فهمیدم، بستن
            </button>
          }
        >
          <div className="poem-card poem-in-modal">
            {ROOM4_POEM.map((line, i) => (
              <p key={i} className="poem-line">
                {line}
              </p>
            ))}
          </div>
          <div className="hint-box">
            <strong>💡 راهنما:</strong> {ROOM.hint}
          </div>
        </Modal>
      )}

      {showHelp && (
        <Modal
          onClose={() => setShowHelp(false)}
          title="چطور از خانه فرار کنم؟"
          icon="🧭"
          footer={
            <button type="button" className="btn primary" onClick={() => setShowHelp(false)}>
              فهمیدم
            </button>
          }
        >
          <div className="help-list">
            <p>📜 روی <strong>طومار روی رحل</strong> سمت راست اتاق کلیک کن تا شعر را بخوانی.</p>
            <p>✋ <strong>نشان‌های سنگی</strong> جلوی در را به همان ترتیبی که شعر می‌گوید لمس کن؛ جای هر نشان روی در پر می‌شود.</p>
            <p>↺ هر لمس اشتباه همه‌چیز را از اول شروع می‌کند؛ دکمهٔ «پاک‌کردن» بالا هم همین کار را می‌کند.</p>
            <p className="muted">🎯 {ROOM.goal}</p>
          </div>
        </Modal>
      )}
    </div>
  );
}
