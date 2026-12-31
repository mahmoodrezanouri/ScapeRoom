import { useCallback, useMemo, useRef } from 'react';
import { ROOM13_CLUES, ROOM13_NOTES } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';
import { RoomFrame, useWrongFeedback } from './roomKit.jsx';

const BY_ID = Object.fromEntries(ROOM13_NOTES.map((n) => [n.id, n]));

export default function Room13({ team, send, lastEvent }) {
  const apiRef = useRef(null);
  const shake = useWrongFeedback(lastEvent, 'r13-wrong', apiRef);

  const press = useCallback(
    (id) => {
      if ((team.run.room13.progress || []).includes(id)) return;
      send({ type: 'room13:press', id });
    },
    [send, team]
  );

  const onAction = useCallback(
    (type, payload) => {
      if (type === 'bell') press(payload);
    },
    [press]
  );

  const debug = useMemo(() => ({ press }), [press]);
  const { progress, attempts } = team.run.room13;

  const clue = useMemo(() => ({ title: 'نت‌نامهٔ ستارگان', icon: '🎼', lines: ROOM13_CLUES }), []);

  const help = [
    '🎵 پنج ناقوس رنگی روی قاب چوبی دیوار پشتی آویزان‌اند؛ روی هر ناقوس کلیک کن تا بنوازد.',
    '🎼 نت‌نامه روی پایهٔ نت سمت راست، ترتیب درست نغمه‌ها را نوشته است؛ دکمهٔ «نشانه» هم همان را نشان می‌دهد.',
    '✨ ناقوس‌هایی که به ترتیب درست نواخته شوند روشن و درخشان می‌مانند.',
    '↺ اگر نغمه اشتباه شود، همهٔ ناقوس‌ها خاموش می‌شوند و باید از اول بنوازی.',
  ];

  return (
    <RoomFrame
      room={13}
      state={{ progress, solved: team.run.room13.solved, attempts }}
      onAction={onAction}
      apiRef={apiRef}
      shake={shake}
      clue={clue}
      help={help}
      debug={debug}
      chips={
        <>
          {progress.length > 0 && (
            <span className="hud-chip">
              🎵 {progress.map((id) => BY_ID[id]?.name || id).join(' ← ')}
            </span>
          )}
          {attempts > 0 && (
            <span className="hud-chip">تلاش‌های ناموفق: {faDigits(attempts)}</span>
          )}
          <span className="hud-chip chip-hint">
            🎼 ناقوس‌ها را به ترتیب نت‌نامه بنواز — هر اشتباه از اول شروع می‌کند
          </span>
        </>
      }
    />
  );
}
