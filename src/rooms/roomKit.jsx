// اجزای مشترک رابط کاربری اتاق‌های ۵ تا ۱۴
import { useCallback, useEffect, useRef, useState } from 'react';
import { ROOMS, TOTAL_ROOMS } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';
import { Modal } from '../components/ui.jsx';
import SoundButton from '../components/SoundButton.jsx';
import Room3D from '../three/Room3D.jsx';

/** لرزش دوربین و کلاس هشدار وقتی رویداد اشتباه از سرور می‌رسد. */
export function useWrongFeedback(lastEvent, wrongKind, apiRef, power = 1.8) {
  const [shake, setShake] = useState(false);
  const seen = useRef(lastEvent?.id ?? 0);
  const timer = useRef(null);

  useEffect(() => {
    const ev = lastEvent;
    if (!ev || ev.id === seen.current) return;
    seen.current = ev.id;
    if (ev.kind === wrongKind) {
      setShake(true);
      apiRef.current?.shake(power);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setShake(false), 650);
    }
  }, [lastEvent, wrongKind, apiRef, power]);

  useEffect(() => () => clearTimeout(timer.current), []);
  return shake;
}

/**
 * قاب مشترک اتاق‌های سه‌بعدی: HUD بالا، نوار چیپ‌ها، مودال نشانه، مودال راهنما و ثبت هوک تست.
 */
export function RoomFrame({
  room,
  state,
  onAction,
  apiRef,
  clue,
  help,
  chips,
  actions,
  debug,
  children,
  frozen = false,
  shake = false,
}) {
  const meta = ROOMS[room];
  const [showClue, setShowClue] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const openClue = useCallback(() => {
    apiRef.current?.unlock?.();
    setShowClue(true);
  }, [apiRef]);

  const handleAction = useCallback(
    (type, payload, id) => {
      if (type === 'clue') {
        openClue();
        return;
      }
      onAction?.(type, payload, id);
    },
    [onAction, openClue]
  );

  useEffect(() => {
    if (!debug) return undefined;
    const key = `__eh${room}`;
    window[key] = debug;
    return () => {
      delete window[key];
    };
  }, [room, debug]);

  const openHelp = useCallback(() => {
    apiRef.current?.unlock?.();
    setShowHelp(true);
  }, [apiRef]);

  return (
    <div className={`r3d-room ${shake ? 'flash-bad-3d' : ''}`}>
      <Room3D
        room={room}
        state={state}
        onAction={handleAction}
        frozen={frozen || showClue || showHelp}
        apiRef={apiRef}
      >
        <div className="r3d-hud-top">
          <div className="r3d-room-badge">
            <span className="r3d-room-icon" aria-hidden="true">{meta.icon}</span>
            <div>
              <div className="r3d-room-step">
                اتاق {faDigits(room)} از {faDigits(TOTAL_ROOMS)}
              </div>
              <strong className="r3d-room-name">{meta.name}</strong>
            </div>
          </div>
          <div className="r3d-hud-actions">
            <SoundButton room={room} />
            {clue && (
              <button type="button" className="hud-btn" onClick={openClue}>
                {clue.button || '📜 نشانه'}
              </button>
            )}
            {actions}
            <button type="button" className="hud-btn" onClick={openHelp}>
              ❔ راهنما
            </button>
          </div>
        </div>

        <div className="r3d-hud-chips">{chips}</div>
      </Room3D>

      {showClue && clue && (
        <Modal
          onClose={() => setShowClue(false)}
          title={clue.title}
          icon={clue.icon || '📜'}
          footer={
            <button type="button" className="btn primary" onClick={() => setShowClue(false)}>
              فهمیدم، بستن
            </button>
          }
        >
          {clue.poem ? (
            <div className="poem-card poem-in-modal">
              {clue.poem.map((line, i) => (
                <p key={i} className="poem-line">
                  {line}
                </p>
              ))}
            </div>
          ) : (
            <ol className="clue-list modal-clues">
              {(clue.lines || []).map((line, i) => (
                <li key={i} className="clue-note">
                  <span className="clue-num">{faDigits(i + 1)}</span>
                  <span>{line}</span>
                </li>
              ))}
            </ol>
          )}
          {clue.extra}
          <div className="hint-box">
            <strong>💡 راهنما:</strong> {clue.hint || meta.hint}
          </div>
        </Modal>
      )}

      {showHelp && (
        <Modal
          onClose={() => setShowHelp(false)}
          title="چطور از این اتاق فرار کنم؟"
          icon="🧭"
          footer={
            <button type="button" className="btn primary" onClick={() => setShowHelp(false)}>
              فهمیدم
            </button>
          }
        >
          <div className="help-list">
            {(help || []).map((line, i) => (
              <p key={i}>{line}</p>
            ))}
            <p className="muted">🎯 {meta.goal}</p>
            <p className="muted">💡 {meta.hint}</p>
          </div>
        </Modal>
      )}
      {children}
    </div>
  );
}
