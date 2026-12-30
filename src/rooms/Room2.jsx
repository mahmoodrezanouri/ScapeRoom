import { useCallback, useEffect, useRef, useState } from 'react';
import { ROOMS, ROOM2_CLUES, ROOM2_SWITCHES } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';
import { Modal } from '../components/ui.jsx';
import SoundButton from '../components/SoundButton.jsx';
import Room3D from '../three/Room3D.jsx';

const ROOM = ROOMS[2];

export default function Room2({ team, send, lastEvent }) {
  const [shake, setShake] = useState(false);
  const [showNote, setShowNote] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const apiRef = useRef(null);
  const seenEvent = useRef(lastEvent?.id ?? 0);

  useEffect(() => {
    const ev = lastEvent;
    if (!ev || ev.id === seenEvent.current) return;
    seenEvent.current = ev.id;
    if (ev.kind === 'r2-wrong') {
      setShake(true);
      setTimeout(() => setShake(false), 650);
      apiRef.current?.shake(1.6);
    }
  }, [lastEvent]);

  const toggle = useCallback(
    (color) => {
      send({ type: 'room2:toggle', color });
    },
    [send]
  );

  const test = useCallback(() => {
    send({ type: 'room2:test' });
  }, [send]);

  const openNote = useCallback(() => {
    apiRef.current?.unlock();
    setShowNote(true);
  }, []);

  const onAction = useCallback(
    (type, payload) => {
      if (type === 'lever') toggle(payload);
      else if (type === 'test') test();
      else if (type === 'note') openNote();
    },
    [toggle, test, openNote]
  );

  useEffect(() => {
    window.__eh2 = { toggle, test, openNote };
    return () => {
      delete window.__eh2;
    };
  }, [toggle, test, openNote]);

  const { switches, attempts } = team.run.room2;
  const onCount = ROOM2_SWITCHES.filter((s) => switches[s.id]).length;

  return (
    <div className={`r3d-room ${shake ? 'flash-bad-3d' : ''}`}>
      <Room3D room={2} state={{ switches, attempts }} onAction={onAction} frozen={showNote || showHelp} apiRef={apiRef}>
        <div className="r3d-hud-top">
          <div className="r3d-room-badge">
            <span className="r3d-room-icon" aria-hidden="true">{ROOM.icon}</span>
            <div>
              <div className="r3d-room-step">اتاق {faDigits(2)} از {faDigits(4)}</div>
              <strong className="r3d-room-name">{ROOM.name}</strong>
            </div>
          </div>
          <div className="r3d-hud-actions">
            <SoundButton room={2} />
            <button type="button" className="hud-btn" onClick={openNote}>
              📝 یادداشت
            </button>
            <button type="button" className="hud-btn" onClick={() => setShowHelp(true)}>
              ❔ راهنما
            </button>
          </div>
        </div>

        <div className="r3d-hud-chips">
          <span className="hud-chip">
            کلیدهای روشن: <strong>{faDigits(onCount)}</strong> از {faDigits(ROOM2_SWITCHES.length)}
          </span>
          {attempts > 0 && (
            <span className="hud-chip">تلاش‌های ناموفق: {faDigits(attempts)}</span>
          )}
          <span className="hud-chip chip-hint">⚡ پنل برق وسط دیوار کتابخانه را پیدا کن</span>
        </div>
      </Room3D>

      {showNote && (
        <Modal
          onClose={() => setShowNote(false)}
          title="یادداشت کنار پنل"
          icon="📝"
          footer={
            <button type="button" className="btn primary" onClick={() => setShowNote(false)}>
              فهمیدم، بستن
            </button>
          }
        >
          <ol className="clue-list modal-clues">
            {ROOM2_CLUES.map((clue, i) => (
              <li key={i} className="clue-note">
                <span className="clue-num">{faDigits(i + 1)}</span>
                <span>{clue}</span>
              </li>
            ))}
          </ol>
          <div className="hint-box">
            <strong>💡 راهنما:</strong> {ROOM.hint}
          </div>
        </Modal>
      )}

      {showHelp && (
        <Modal
          onClose={() => setShowHelp(false)}
          title="چطور از اتاق فرار کنم؟"
          icon="🧭"
          footer={
            <button type="button" className="btn primary" onClick={() => setShowHelp(false)}>
              فهمیدم
            </button>
          }
        >
          <div className="help-list">
            <p>⚡ <strong>پنل برق</strong> روی دیوار پشتی وسط اتاق است؛ روی کلیدهای رنگی کلیک کن تا بالا و پایین شوند.</p>
            <p>🔓 دکمهٔ <strong>«آزمایش ترکیب»</strong> زیر کلیدها، ترکیب فعلی را می‌آزماید.</p>
            <p>📝 روی <strong>یادداشت سنجاق‌شده</strong> کنار پنل کلیک کن تا سرنخ‌ها را بخوانی.</p>
            <p className="muted">🎯 {ROOM.goal}</p>
          </div>
        </Modal>
      )}
    </div>
  );
}
