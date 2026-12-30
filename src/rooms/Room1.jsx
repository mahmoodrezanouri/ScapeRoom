import { useCallback, useEffect, useRef, useState } from 'react';
import { ROOMS, ROOM1_DOOR_ORDER, ROOM1_OBJECTS, SHAPES } from '../../shared/content.js';
import { faDigits, toLatinDigits } from '../lib/format.js';
import { Modal } from '../components/ui.jsx';
import RoomScene from './Scene.jsx';

const ROOM = ROOMS[1];

export default function Room1({ team, send, lastEvent }) {
  const [code, setCode] = useState('');
  const [pending, setPending] = useState(false);
  const [shake, setShake] = useState(false);
  const [flash, setFlash] = useState(null);
  const [notice, setNotice] = useState('');
  const [openObjectId, setOpenObjectId] = useState(null);

  const pendingTimer = useRef(null);
  const shakeTimer = useRef(null);
  const flashTimer = useRef(null);
  const seenEvent = useRef(lastEvent?.id ?? 0);

  useEffect(
    () => () => {
      clearTimeout(pendingTimer.current);
      clearTimeout(shakeTimer.current);
      clearTimeout(flashTimer.current);
    },
    []
  );

  const triggerShake = useCallback((ms = 600) => {
    setShake(true);
    clearTimeout(shakeTimer.current);
    shakeTimer.current = setTimeout(() => setShake(false), ms);
  }, []);

  useEffect(() => {
    const ev = lastEvent;
    if (!ev || ev.id === seenEvent.current) return undefined;
    seenEvent.current = ev.id;
    if (ev.kind === 'r1-wrong') {
      triggerShake(650);
      setFlash('bad');
      clearTimeout(flashTimer.current);
      flashTimer.current = setTimeout(() => setFlash(null), 950);
      setNotice('کد اشتباه بود! دوباره بررسی کن.');
    }
    return undefined;
  }, [lastEvent, triggerShake]);

  const pressDigit = useCallback(
    (d) => {
      if (pending) return;
      setNotice('');
      setCode((c) => (c.length >= 4 ? c : c + d));
    },
    [pending]
  );

  const backspace = () => {
    if (pending) return;
    setNotice('');
    setCode((c) => c.slice(0, -1));
  };

  const clearAll = () => {
    if (pending) return;
    setNotice('');
    setCode('');
  };

  const submit = () => {
    if (pending) return;
    if (code.length !== 4) {
      setNotice('برای باز کردن قفل باید ۴ رقم وارد کنی.');
      triggerShake();
      return;
    }
    if (!send({ type: 'room1:guess', code })) return;
    setPending(true);
    setCode('');
    clearTimeout(pendingTimer.current);
    pendingTimer.current = setTimeout(() => setPending(false), 520);
  };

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
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        backspace();
        e.preventDefault();
      } else if (e.key === 'Enter') {
        // اگر روی دکمه‌ای فوکوس است، بگذار خود دکمه Enter را مدیریت کند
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

  const openObject = openObjectId ? ROOM1_OBJECTS.find((o) => o.id === openObjectId) : null;

  return (
    <RoomScene
      room={1}
      icon={ROOM.icon}
      name={ROOM.name}
      goal={ROOM.goal}
      intro={ROOM.intro}
      img="/rooms/room1.jpg"
      seed={1}
      dust={20}
      className={flash === 'bad' ? 'flash-bad' : ''}
    >
      <div className="r1-stage">
        <section className={`r1-door door-panel ${shake ? 'shake' : ''}`} aria-label="قفل چهاررقمی روی در">
          <div className="r1-door-crest" aria-hidden="true">
            ✦
          </div>
          <div className="door-panel-head">
            <span className="lock-icon" aria-hidden="true">
              {pending ? '⏳' : '🔒'}
            </span>
            <div>
              <h3 className="panel-title">قفل چهاررقمی</h3>
              <p className="door-order-label">ترتیب شکل‌ها روی در (از چپ به راست):</p>
            </div>
          </div>

          <div className="door-shapes">
            {ROOM1_DOOR_ORDER.map((shapeId) => {
              const shape = SHAPES[shapeId];
              return (
                <div key={shapeId} className="door-shape" title={shape.name}>
                  <span className="shape-symbol" aria-hidden="true">
                    {shape.symbol}
                  </span>
                  <span className="shape-name">{shape.name}</span>
                </div>
              );
            })}
          </div>

          <div className="code-display" dir="ltr" aria-label="کد وارد شده">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={`code-slot ${code[i] ? 'filled' : ''} ${code.length === i && !pending ? 'active' : ''}`}
              >
                {code[i] ? faDigits(code[i]) : ''}
              </span>
            ))}
          </div>

          {notice && <p className="inline-notice">{notice}</p>}

          <div className="keypad" dir="ltr">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <button
                key={n}
                type="button"
                className="key"
                onClick={() => pressDigit(String(n))}
                onMouseDown={(e) => e.preventDefault()}
                disabled={pending}
              >
                {faDigits(n)}
              </button>
            ))}
            <button
              type="button"
              className="key key-util"
              onClick={clearAll}
              onMouseDown={(e) => e.preventDefault()}
              disabled={pending}
              aria-label="پاک کردن همهٔ ارقام"
              title="پاک کردن همه"
            >
              C
            </button>
            <button
              type="button"
              className="key"
              onClick={() => pressDigit('0')}
              onMouseDown={(e) => e.preventDefault()}
              disabled={pending}
            >
              {faDigits(0)}
            </button>
            <button
              type="button"
              className="key key-util"
              onClick={backspace}
              onMouseDown={(e) => e.preventDefault()}
              disabled={pending}
              aria-label="پاک کردن آخرین رقم"
              title="پاک کردن آخرین رقم"
            >
              ⌫
            </button>
          </div>

          <button
            type="button"
            className="btn primary block open-btn"
            onClick={submit}
            onMouseDown={(e) => e.preventDefault()}
            disabled={pending}
          >
            {pending ? 'در حال بررسی…' : '🔓 باز کردن قفل'}
          </button>
          <p className="keyboard-hint">
            با صفحه‌کلید هم می‌شود: ارقام را بزن، با Enter تأیید کن و با Backspace پاک کن.
          </p>
        </section>

        <section className="r1-hotspots objects-panel" aria-label="اشیای سرسرا">
          <div className="r1-hotspot-head">
            <h3 className="section-title">🔍 اشیای سرسرا را بررسی کن</h3>
            <p className="muted small-note">
              روی هر شیء بزن تا معمایش را ببینی. حواست باشد هر شیء چه شکلی دارد!
            </p>
          </div>

          <div className="r1-hotspot-layer">
            {ROOM1_OBJECTS.map((obj, i) => {
              const shape = SHAPES[obj.shape];
              return (
                <button
                  key={obj.id}
                  type="button"
                  className={`object-card hotspot hotspot-${obj.id}`}
                  style={{ '--hd': `${i * -0.8}s` }}
                  onClick={() => setOpenObjectId(obj.id)}
                >
                  <span className="hotspot-ring" aria-hidden="true" />
                  <span className="object-icon" aria-hidden="true">
                    {obj.icon}
                  </span>
                  <span className="hotspot-tag">
                    <span className="object-title">{obj.title}</span>
                    <span className="object-shape">
                      <span aria-hidden="true">{shape.symbol}</span> {shape.name}
                    </span>
                  </span>
                  <span className="object-cta">بررسی ←</span>
                </button>
              );
            })}
          </div>

          <div className="hint-box">
            <strong>💡 راهنما:</strong> {ROOM.hint}
          </div>
        </section>
      </div>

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
    </RoomScene>
  );
}
