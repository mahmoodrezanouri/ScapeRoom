import { useCallback, useMemo, useRef } from 'react';
import { ROOM12_CLUES, ROOM12_SYMBOLS, ROOM12_TOTEMS } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';
import { RoomFrame, useWrongFeedback } from './roomKit.jsx';

export default function Room12({ team, send, lastEvent }) {
  const apiRef = useRef(null);
  const shake = useWrongFeedback(lastEvent, 'r12-wrong', apiRef);

  const turn = useCallback((index) => send({ type: 'room12:turn', index }), [send]);
  const test = useCallback(() => send({ type: 'room12:test' }), [send]);

  const onAction = useCallback(
    (type, payload) => {
      if (type === 'totem') turn(payload);
      else if (type === 'test') test();
    },
    [turn, test]
  );

  const debug = useMemo(() => ({ turn, test }), [turn, test]);
  const { totems, attempts } = team.run.room12;

  const clue = useMemo(() => ({ title: 'کتیبهٔ معبد', icon: '🗿', lines: ROOM12_CLUES }), []);

  const help = [
    '🗿 چهار توتم سنگی روی دیوار پشتی قرار دارند؛ روی هر توتم کلیک کن تا نشانش بین ماه، خورشید و ستاره بچرخد.',
    '📜 کتیبهٔ معبد روی دیوار شرقی نشان درست هر توتم را از چپ به راست نوشته است؛ دکمهٔ «نشانه» هم همان را نشان می‌دهد.',
    '☀️ وقتی نشان هر چهار توتم درست بود، سنگ خورشید وسط اتاق را فشار بده.',
    '↺ اگر نشان‌ها درست نباشند، سنگ خورشید کاری نمی‌کند و می‌توانی دوباره تنظیم کنی.',
  ];

  return (
    <RoomFrame
      room={12}
      state={{ totems, solved: team.run.room12.solved, attempts }}
      onAction={onAction}
      apiRef={apiRef}
      shake={shake}
      clue={clue}
      help={help}
      debug={debug}
      chips={
        <>
          {ROOM12_TOTEMS.map((totem, i) => {
            const sym = ROOM12_SYMBOLS[(Number(totems?.[i]) || 0) % ROOM12_SYMBOLS.length];
            return (
              <span key={totem.id} className="hud-chip">
                {sym.icon} {totem.name}: <strong>{sym.name}</strong>
              </span>
            );
          })}
          {attempts > 0 && (
            <span className="hud-chip">تلاش‌های ناموفق: {faDigits(attempts)}</span>
          )}
          <span className="hud-chip chip-hint">
            ☀️ نشان توتم‌ها را طبق کتیبه تنظیم کن، سپس سنگ خورشید را فشار بده
          </span>
        </>
      }
    />
  );
}
