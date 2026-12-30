import { useCallback, useEffect, useRef, useState } from 'react';
import { ROOMS } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';
import { Modal } from '../components/ui.jsx';
import SoundButton from '../components/SoundButton.jsx';
import Room3D from '../three/Room3D.jsx';

const ROOM = ROOMS[3];

export default function Room3({ team, send }) {
  const [showHelp, setShowHelp] = useState(false);
  const apiRef = useRef(null);

  const clickLamp = useCallback(
    (i) => {
      send({ type: 'room3:click', index: i });
    },
    [send]
  );

  const onAction = useCallback(
    (type, payload) => {
      if (type === 'lamp') clickLamp(payload);
    },
    [clickLamp]
  );

  useEffect(() => {
    window.__eh3 = { click: clickLamp };
    return () => {
      delete window.__eh3;
    };
  }, [clickLamp]);

  const { lights, clicks } = team.run.room3;
  const litCount = lights.filter(Boolean).length;

  return (
    <div className="r3d-room">
      <Room3D room={3} state={{ lights, clicks }} onAction={onAction} frozen={showHelp} apiRef={apiRef}>
        <div className="r3d-hud-top">
          <div className="r3d-room-badge">
            <span className="r3d-room-icon" aria-hidden="true">{ROOM.icon}</span>
            <div>
              <div className="r3d-room-step">اتاق {faDigits(3)} از {faDigits(4)}</div>
              <strong className="r3d-room-name">{ROOM.name}</strong>
            </div>
          </div>
          <div className="r3d-hud-actions">
            <SoundButton room={3} />
            <button type="button" className="hud-btn" onClick={() => setShowHelp(true)}>
              ❔ راهنما
            </button>
          </div>
        </div>

        <div className="r3d-hud-chips">
          <span className="hud-chip">
            💡 چراغ‌های روشن: <strong>{faDigits(litCount)}</strong> از {faDigits(9)}
          </span>
          <span className="hud-chip">
            🖱️ کلیک‌ها: <strong>{faDigits(clicks)}</strong>
          </span>
          <span className="hud-chip chip-hint">چراغ‌ها روی دیوار پشتی‌اند — همه را خاموش کن</span>
        </div>
      </Room3D>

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
            <p>💡 با لمس هر چراغ روی دیوار، خودش و چراغ‌های بالا، پایین، چپ و راستش هم‌زمان تغییر حالت می‌دهند.</p>
            <p>🌑 روشنایی اتاق واقعاً به چراغ‌های روشن بستگی دارد؛ هدف: خاموش کردن همهٔ چراغ‌ها.</p>
            <p className="muted">🎯 {ROOM.goal} — {ROOM.hint}</p>
          </div>
        </Modal>
      )}
    </div>
  );
}
