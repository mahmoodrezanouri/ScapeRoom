import { useCallback, useMemo, useRef } from 'react';
import { ROOM8_CLUES } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';
import { RoomFrame } from './roomKit.jsx';

export default function Room8({ team, send }) {
  const apiRef = useRef(null);

  const flip = useCallback((index) => send({ type: 'room8:flip', index }), [send]);

  const onAction = useCallback(
    (type, payload) => {
      if (type === 'mirror') flip(payload);
    },
    [flip]
  );

  const debug = useMemo(() => ({ flip }), [flip]);
  const { open, matched, attempts, show } = team.run.room8;
  const pairs = Math.floor((matched || []).length / 2);

  const clue = useMemo(() => ({ title: 'تابلوی گالری آینه‌ها', icon: '🪞', lines: ROOM8_CLUES }), []);

  const help = [
    '🪞 شش آینه روی دیوار پشتی هستند؛ در هر نوبت دو آینه را لمس کن تا نشان پشتشان را ببینی.',
    '🌙 اگر دو نشان یکی باشند (ماه، خورشید یا ستاره) آن جفت برای همیشه روشن می‌ماند؛ وگرنه با انتخاب جفت بعدی دوباره پنهان می‌شوند.',
    '🧠 جای نشان‌ها را به خاطر بسپار و هر سه جفت را پیدا کن.',
    '📜 تابلوی گالری روی دیوار شرقی قوانین را یادآوری می‌کند.',
  ];

  const revealedLabels = Object.entries(show || {})
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([i, sym]) => `آینهٔ ${faDigits(Number(i) + 1)}: ${sym === 'moon' ? '🌙' : sym === 'sun' ? '☀️' : '⭐'}`);

  return (
    <RoomFrame
      room={8}
      state={{ open, matched, show, solved: team.run.room8.solved, attempts }}
      onAction={onAction}
      apiRef={apiRef}
      clue={clue}
      help={help}
      debug={debug}
      chips={
        <>
          <span className="hud-chip">
            🪞 جفت‌های پیدا شده: <strong>{faDigits(pairs)}</strong> از {faDigits(3)}
          </span>
          {(open || []).length > 0 && (
            <span className="hud-chip">باز: آینه‌های {open.map((i) => faDigits(i + 1)).join(' و ')}</span>
          )}
          {revealedLabels.length > 0 && (
            <span className="hud-chip">{revealedLabels.join(' · ')}</span>
          )}
          {attempts > 0 && (
            <span className="hud-chip">نوبت‌ها: {faDigits(attempts)}</span>
          )}
          <span className="hud-chip chip-hint">
            🪞 در هر نوبت دو آینه را لمس کن — جفت‌های هم‌نشان را پیدا کن
          </span>
        </>
      }
    />
  );
}
