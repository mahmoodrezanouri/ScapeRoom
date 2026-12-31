import { useCallback, useMemo, useRef } from 'react';
import { ROOM9_CLUES, ROOM9_JARS } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';
import { RoomFrame, useWrongFeedback } from './roomKit.jsx';

const MAX = 3;

export default function Room9({ team, send, lastEvent }) {
  const apiRef = useRef(null);
  const shake = useWrongFeedback(lastEvent, 'r9-wrong', apiRef);

  const add = useCallback((id) => send({ type: 'room9:add', id }), [send]);
  const cook = useCallback(() => send({ type: 'room9:cook' }), [send]);

  const onAction = useCallback(
    (type, payload) => {
      if (type === 'jar') add(payload);
      else if (type === 'cook') cook();
    },
    [add, cook]
  );

  const debug = useMemo(() => ({ add, cook }), [add, cook]);
  const { jars, attempts } = team.run.room9;

  const clue = useMemo(() => ({ title: 'دستور پخت سوپ جادویی', icon: '🍲', lines: ROOM9_CLUES }), []);

  const help = [
    '🧂 چهار سبوی پیمانه‌ای روی کانتر روبه‌روی شماست؛ روی هر سبو کلیک کن تا یک پیمانه به آن اضافه شود.',
    '🔢 هر سبو تا ۳ پیمانه پر می‌شود و کلیک چهارم دوباره آن را خالی می‌کند.',
    '📜 دستور پخت روی تخته‌سیاه دیوار پشتی نوشته شده؛ دکمهٔ «نشانه» هم همان را نشان می‌دهد.',
    '🍲 وقتی پیمانه‌ها دقیقاً مطابق دستور بود، روی دیگ وسط اتاق کلیک کن تا سوپ بپزد.',
  ];

  const total = ROOM9_JARS.reduce((sum, j) => sum + (Number(jars[j.id]) || 0), 0);

  return (
    <RoomFrame
      room={9}
      state={{ jars, solved: team.run.room9.solved, attempts }}
      onAction={onAction}
      apiRef={apiRef}
      shake={shake}
      clue={clue}
      help={help}
      debug={debug}
      chips={
        <>
          {ROOM9_JARS.map((jar) => (
            <span key={jar.id} className="hud-chip">
              {jar.icon} {jar.name}: <strong>{faDigits(jars[jar.id] || 0)}</strong>
            </span>
          ))}
          {total > 0 && <span className="hud-chip">مجموع پیمانه‌ها: {faDigits(total)}</span>}
          {attempts > 0 && (
            <span className="hud-chip">تلاش‌های ناموفق: {faDigits(attempts)}</span>
          )}
          <span className="hud-chip chip-hint">
            🍲 پیمانه‌ها را طبق دستور بریز و روی دیگ وسط اتاق کلیک کن
          </span>
        </>
      }
    />
  );
}
