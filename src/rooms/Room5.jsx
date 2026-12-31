import { useCallback, useMemo, useRef } from 'react';
import { ROOM5_CLUES, ROOM5_PLANTS } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';
import { RoomFrame, useWrongFeedback } from './roomKit.jsx';

const BY_ID = Object.fromEntries(ROOM5_PLANTS.map((p) => [p.id, p]));

export default function Room5({ team, send, lastEvent }) {
  const apiRef = useRef(null);
  const shake = useWrongFeedback(lastEvent, 'r5-wrong', apiRef);

  const press = useCallback(
    (id) => {
      if ((team.run.room5.progress || []).includes(id)) return;
      send({ type: 'room5:press', id });
    },
    [send, team]
  );

  const onAction = useCallback(
    (type, payload) => {
      if (type === 'plant') press(payload);
    },
    [press]
  );

  const debug = useMemo(() => ({ press }), [press]);
  const { progress, attempts } = team.run.room5;

  const clue = useMemo(
    () => ({ title: 'تابلوی باغبان', icon: '🌿', lines: ROOM5_CLUES }),
    []
  );

  const help = [
    '🌿 گلدان‌ها روی میز باغبانی روبه‌روی شما هستند؛ روی هر گل کلیک یا لمس کن تا آبش بدهی.',
    '📜 تابلوی باغبان روی دیوار شرقی ترتیب درست آب‌دادن را نوشته است؛ دکمهٔ «نشانه» در بالا هم همان را نشان می‌دهد.',
    '✨ گل‌هایی که به ترتیب درست انتخاب شوند شکفته و درخشان می‌مانند.',
    '↺ اگر ترتیب اشتباه شود، گل‌ها دوباره غنچه می‌شوند و باید از اول شروع کنی.',
  ];

  return (
    <RoomFrame
      room={5}
      state={{ progress, solved: team.run.room5.solved, attempts }}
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
              🌿 {progress.map((id) => BY_ID[id]?.name || id).join(' ← ')}
            </span>
          )}
          {attempts > 0 && (
            <span className="hud-chip">تلاش‌های ناموفق: {faDigits(attempts)}</span>
          )}
          <span className="hud-chip chip-hint">
            ✋ چهار گلدان روی میز باغبانی — به ترتیب تابلوی باغبان آب بده
          </span>
        </>
      }
    />
  );
}
