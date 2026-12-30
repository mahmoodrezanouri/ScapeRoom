import { useCallback, useEffect, useRef, useState } from 'react';
import { ROOMS, ROOM1_OBJECTS, SHAPES } from '../../shared/content.js';
import { faDigits, toLatinDigits } from '../lib/format.js';
import { Modal } from '../components/ui.jsx';
import SoundButton from '../components/SoundButton.jsx';
import Room3D from '../three/Room3D.jsx';

const ROOM = ROOMS[1];

export default function Room1({ team, send, lastEvent }) {
  const [code, setCode] = useState('');
  const [pending, setPending] = useState(false);
  const [shake, setShake] = useState(false);
  const [notice, setNotice] = useState('');
  const [openObjectId, setOpenObjectId] = useState(null);
  const [showHelp, setShowHelp] = useState(false);

  const apiRef = useRef(null);
  const codeRef = useRef('');
  const pendingRef = useRef(false);
  const pendingTimer = useRef(null);
  const seenEvent = useRef(lastEvent?.id ?? 0);

  codeRef.current = code;

  useEffect(
    () => () => {
      clearTimeout(pendingTimer.current);
    },
    []
  );

  useEffect(() => {
    const ev = lastEvent;
    if (!ev || ev.id === seenEvent.current) return;
    seenEvent.current = ev.id;
    if (ev.kind === 'r1-wrong') {
      setShake(true);
      setTimeout(() => setShake(false), 650);
      setNotice('کد اشتباه بود! دوباره بررسی کن.');
      apiRef.current?.shake(1.6);
    }
  }, [lastEvent]);

  const pressDigit = useCallback((d) => {
    if (pendingRef.current) return;
    setNotice('');
    setCode((c) => (c.length >= 4 ? c : c + d));
  }, []);

  const submit = useCallback(() => {
    const c = codeRef.current;
    if (pendingRef.current) return;
    if (c.length !== 4) {
      setNotice('برای باز کردن قفل باید ۴ رقم وارد کنی.');
      apiRef.current?.shake(0.8);
      return;
    }
    if (!send({ type: 'room1:guess', code: c })) return;
    pendingRef.current = true;
    setPending(true);
    setCode('');
    clearTimeout(pendingTimer.current);
    pendingTimer.current = setTimeout(() => {
      pendingRef.current = false;
      setPending(false);
    }, 520);
  }, [send]);

  const backspace = useCallback(() => {
    if (pendingRef.current) return;
    setNotice('');
    setCode((c) => c.slice(0, -1));
  }, []);

  const clearAll = useCallback(() => {
    if (pendingRef.current) return;
    setNotice('');
    setCode('');
  }, []);

  const openObjectById = useCallback((id) => {
    apiRef.current?.unlock();
    setOpenObjectId(id);
  }, []);

  /* کیبورد فیزیکی */
  useEffect(() => {
    const onKey = (e) => {
      if (openObjectId || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target;
      const tag = target && target.tagName ? target.tagName : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (/^[0-9]$/.test(e.key)) {
        pressDigit(e.key);
        e.preventDefault();
      } else if (/^[۰-۹]$/.test(e.key)) {
        pressDigit(toLatinDigits(e.key));
        e.preventDefault();
      } else if (e.key === 'Backspace') {
        backspace();
        e.preventDefault();
      } else if (e.key === 'Enter') {
        if (target && typeof target.closest === 'function' && target.closest('button, a')) return;
        submit();
        e.preventDefault();
      } else if (e.key === 'Escape') {
        clearAll();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const onAction = useCallback(
    (type, payload) => {
      if (type === 'digit') pressDigit(payload);
      else if (type === 'clear') clearAll();
      else if (type === 'back') backspace();
      else if (type === 'submit') submit();
      else if (type === 'object') openObjectById(payload);
    },
    [pressDigit, clearAll, backspace, submit, openObjectById]
  );

  /* هک تست E2E */
  useEffect(() => {
    window.__eh1 = {
      openObject: openObjectById,
      digit: pressDigit,
      submit,
      clear: clearAll,
      back: backspace,
      code: () => codeRef.current,
      debug: () => ({ code: codeRef.current, pending: pendingRef.current, notice, modal: openObjectId }),
    };
    return () => {
      delete window.__eh1;
    };
  }, [openObjectById, pressDigit, submit, clearAll, backspace, notice, openObjectId]);

  const openObject = openObjectId ? ROOM1_OBJECTS.find((o) => o.id === openObjectId) : null;
  const attempts = team.run.room1.attempts;

  return (
    <div className={`r3d-room ${shake ? 'flash-bad-3d' : ''}`}>
      <Room3D
        room={1}
        state={{ code, pending }}
        onAction={onAction}
        frozen={Boolean(openObjectId) || showHelp}
        apiRef={apiRef}
      >
        <div className="r3d-hud-top">
          <div className="r3d-room-badge">
            <span className="r3d-room-icon" aria-hidden="true">{ROOM.icon}</span>
            <div>
              <div className="r3d-room-step">اتاق {faDigits(1)} از {faDigits(4)}</div>
              <strong className="r3d-room-name">{ROOM.name}</strong>
            </div>
          </div>
          <div className="r3d-hud-actions">
            <SoundButton room={1} />
            <button type="button" className="hud-btn" onClick={() => setShowHelp(true)}>
              ❔ راهنما
            </button>
          </div>
        </div>

        <div className="r3d-hud-chips">
          {notice && <span className="hud-chip chip-warn">{notice}</span>}
          {attempts > 0 && (
            <span className="hud-chip">تلاش ناموفق: {faDigits(attempts)}</span>
          )}
          <span className="hud-chip chip-hint">
            🔑 قفل چهاررقمی روی دیوار کنار در — اشیای سرسرا را بررسی کن
          </span>
        </div>
      </Room3D>

      {openObject && (
        <Modal
          onClose={() => setOpenObjectId(null)}
          title={openObject.title}
          icon={openObject.icon}
          footer={
            <button type="button" className="btn primary" onClick={() => setOpenObjectId(null)}>
              فهمیدم، بستن
            </button>
          }
        >
          <div className="object-modal-shape">
            <span className="shape-symbol" aria-hidden="true">
              {SHAPES[openObject.shape].symbol}
            </span>
            <span>
              نشان این شیء: <strong>{SHAPES[openObject.shape].name}</strong>
            </span>
          </div>
          <p className="object-modal-text">{openObject.text}</p>
          <p className="muted small-note">رقم این شکل را به خاطر بسپار؛ برای باز کردن قفل به آن نیاز داری.</p>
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
            <p>🚶 <strong>حرکت:</strong> کلیدهای W/A/S/D یا اهرم لمسی پایین صفحه.</p>
            <p>👁️ <strong>نگاه:</strong> کشیدن ماوس (یا کلیک برای قفل‌کردن نگاه) / کشیدن انگشت.</p>
            <p>👆 <strong>تعامل:</strong> روی اشیای بدرخش (تابلو، ساعت، میز شمع‌ها، دفترچه، کیپد دیوار) کلیک یا لمس کن. با کیبورد هم می‌توانی رقم بزنی و Enter را بزنی.</p>
            <p className="muted">🎯 {ROOM.goal} — {ROOM.hint}</p>
          </div>
        </Modal>
      )}
    </div>
  );
}
