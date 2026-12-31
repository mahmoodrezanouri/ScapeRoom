import { useCallback, useMemo, useRef } from 'react';
import { ROOM6_CLUES, ROOM6_FLASKS } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';
import { RoomFrame, useWrongFeedback } from './roomKit.jsx';

export default function Room6({ team, send, lastEvent }) {
  const apiRef = useRef(null);
  const shake = useWrongFeedback(lastEvent, 'r6-wrong', apiRef);

  const toggle = useCallback((id) => send({ type: 'room6:toggle', id }), [send]);
  const test = useCallback(() => send({ type: 'room6:test' }), [send]);

  const onAction = useCallback(
    (type, payload) => {
      if (type === 'flask') toggle(payload);
      else if (type === 'test') test();
    },
    [toggle, test]
  );

  const debug = useMemo(() => ({ toggle, test }), [toggle, test]);
  const { flasks, attempts } = team.run.room6;
  const active = ROOM6_FLASKS.filter((f) => flasks[f.id]);

  const clue = useMemo(() => ({ title: 'دستور معجون جاودانگی', icon: '⚗️', lines: ROOM6_CLUES }), []);

  const help = [
    '⚗️ پنج شیشه روی میز روبه‌روی شما هستند؛ روی هر شیشه کلیک کن تا در حالت انتخاب (روشن) یا خاموش قرار بگیرد.',
    '📜 دستور معجون روی دیوار غربی نوشته شده؛ دروی دکمهٔ «نشانه» هم می‌توانی آن را بخوانی.',
    '🔴 وقتی شیشه‌های درست روشن بودند، دکمهٔ سرخ «آزمایش» را روی سکوی سمت راست فشار بده.',
    '↺ اگر ترکیب اشتباه باشد معجون درست نمی‌شود و می‌توانی دوباره امتحان کنی.',
  ];

  return (
    <RoomFrame
      room={6}
      state={{ flasks, solved: team.run.room6.solved, attempts }}
      onAction={onAction}
      apiRef={apiRef}
      shake={shake}
      clue={clue}
      help={help}
      debug={debug}
      chips={
        <>
          <span className="hud-chip">
            🧪 شیشه‌های روشن: <strong>{faDigits(active.length)}</strong> از {faDigits(ROOM6_FLASKS.length)}
          </span>
          {active.length > 0 && (
            <span className="hud-chip">{active.map((f) => f.name).join('، ')}</span>
          )}
          {attempts > 0 && (
            <span className="hud-chip">تلاش‌های ناموفق: {faDigits(attempts)}</span>
          )}
          <span className="hud-chip chip-hint">
            ✋ شیشه‌های روی میز را انتخاب کن و دکمهٔ سرخ «آزمایش» را بزن
          </span>
        </>
      }
    />
  );
}
