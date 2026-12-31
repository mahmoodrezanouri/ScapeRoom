import { useCallback, useMemo, useRef } from 'react';
import { ROOM7_CLOCKS, ROOM7_CLUES } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';
import { RoomFrame, useWrongFeedback } from './roomKit.jsx';

export default function Room7({ team, send, lastEvent }) {
  const apiRef = useRef(null);
  const shake = useWrongFeedback(lastEvent, 'r7-wrong', apiRef);

  const turn = useCallback((index) => send({ type: 'room7:turn', index }), [send]);
  const test = useCallback(() => send({ type: 'room7:test' }), [send]);

  const onAction = useCallback(
    (type, payload) => {
      if (type === 'clock') turn(payload);
      else if (type === 'test') test();
    },
    [turn, test]
  );

  const debug = useMemo(() => ({ turn, test }), [turn, test]);
  const { dials, attempts } = team.run.room7;

  const clue = useMemo(() => ({ title: 'دفترچهٔ ساعت‌ساز', icon: '📖', lines: ROOM7_CLUES }), []);

  const help = [
    '🕰️ سه ساعت بزرگ روی دیوار پشتی قرار دارند؛ روی هر ساعت کلیک کن تا عقربه‌اش یک ساعت جلو برود.',
    '📖 دفترچهٔ ساعت‌ساز روی میز سمت چپ است؛ زمان درست هر سه ساعت را نوشته است.',
    '🎛️ وقتی هر سه ساعت روی زمان درست بودند، اهرم سرخ «آزمایش» را در سمت راست اتاق بکش.',
    '↺ اگر ساعت‌ها درست نباشند، اهرم کاری نمی‌کند و می‌توانی دوباره تنظیم کنی.',
  ];

  return (
    <RoomFrame
      room={7}
      state={{ dials, solved: team.run.room7.solved, attempts }}
      onAction={onAction}
      apiRef={apiRef}
      shake={shake}
      clue={clue}
      help={help}
      debug={debug}
      chips={
        <>
          {ROOM7_CLOCKS.map((clock, i) => (
            <span key={clock.id} className="hud-chip">
              {clock.icon} {clock.name}: <strong>{faDigits(dials[i])}</strong>
            </span>
          ))}
          {attempts > 0 && (
            <span className="hud-chip">تلاش‌های ناموفق: {faDigits(attempts)}</span>
          )}
          <span className="hud-chip chip-hint">
            🕰️ روی ساعت‌ها کلیک کن تا روی زمان درست بروند، سپس اهرم آزمایش را بکش
          </span>
        </>
      }
    />
  );
}
