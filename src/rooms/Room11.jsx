import { useCallback, useMemo, useRef } from 'react';
import { ROOM11_CLUES, ROOM11_GEARS } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';
import { RoomFrame } from './roomKit.jsx';

export default function Room11({ team, send }) {
  const apiRef = useRef(null);

  const toggle = useCallback((index) => send({ type: 'room11:toggle', index }), [send]);

  const onAction = useCallback(
    (type, payload) => {
      if (type === 'gear') toggle(payload);
    },
    [toggle]
  );

  const debug = useMemo(() => ({ toggle }), [toggle]);
  const { gears } = team.run.room11;
  const engaged = (gears || []).filter(Boolean).length;

  const clue = useMemo(() => ({ title: 'کتیبهٔ سیاه‌چال', icon: '⛓️', lines: ROOM11_CLUES }), []);

  const help = [
    '⚙️ چهار چرخ‌دنده بالای دروازهٔ آهنی روی دیوار پشتی قرار دارند؛ روی هر چرخ‌دنده کلیک کن تا بچرخد.',
    '🔗 چرخاندن هر چرخ‌دنده، آن چرخ و چرخ‌دندهٔ کناری‌اش را با هم درگیر می‌کند؛ چرخ چهارم چرخ اول را هم می‌گرداند.',
    '📜 کتیبهٔ سیاه‌چال روی دیوار غربی همین قانون را توضیح می‌دهد.',
    '🚪 وقتی هر چهار چرخ‌دنده هم‌زمان درگیر شوند، دروازه بالا می‌رود و راه باز می‌شود.',
  ];

  return (
    <RoomFrame
      room={11}
      state={{ gears, solved: team.run.room11.solved }}
      onAction={onAction}
      apiRef={apiRef}
      clue={clue}
      help={help}
      debug={debug}
      chips={
        <>
          <span className="hud-chip">
            ⚙️ چرخ‌دنده‌های درگیر: <strong>{faDigits(engaged)}</strong> از {faDigits(ROOM11_GEARS.length)}
          </span>
          {ROOM11_GEARS.map((gear, i) => (
            <span key={gear.id} className={`hud-chip ${gears?.[i] ? 'chip-on' : ''}`}>
              {gear.icon} {gear.name}: {gears?.[i] ? 'درگیر' : 'آزاد'}
            </span>
          ))}
          <span className="hud-chip chip-hint">
            ⛓️ روی چرخ‌دنده‌ها کلیک کن تا هر چهارتا هم‌زمان درگیر شوند
          </span>
        </>
      }
    />
  );
}
