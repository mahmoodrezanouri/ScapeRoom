import { useCallback, useMemo, useRef } from 'react';
import { ROOM10_CLUES, ROOM10_TARGET } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';
import { RoomFrame } from './roomKit.jsx';

const TARGET_COUNT = ROOM10_TARGET.filter(Boolean).length;

export default function Room10({ team, send }) {
  const apiRef = useRef(null);

  const toggle = useCallback((index) => send({ type: 'room10:toggle', index }), [send]);

  const onAction = useCallback(
    (type, payload) => {
      if (type === 'star') toggle(payload);
    },
    [toggle]
  );

  const debug = useMemo(() => ({ toggle }), [toggle]);
  const { stars } = team.run.room10;
  const lit = (stars || []).filter(Boolean).length;

  const clue = useMemo(
    () => ({
      title: 'نقشهٔ آسمان',
      icon: '🌌',
      lines: ROOM10_CLUES,
      extra: (
        <div className="clue-grid" dir="ltr" aria-label="الگوی ستارگان">
          {ROOM10_TARGET.map((on, i) => (
            <span key={i} className={`clue-star ${on ? 'on' : ''}`}>
              {on ? '✦' : '·'}
            </span>
          ))}
        </div>
      ),
    }),
    []
  );

  const help = [
    '⭐ روی تختهٔ ستارگان روی دیوار پشتی ۹ ستاره در سه ردیف و سه ستون چیده شده‌اند.',
    '👆 روی هر ستاره کلیک کن تا روشن یا خاموش شود؛ الگوی درست در لحظه بررسی می‌شود.',
    '📜 نقشهٔ آسمان روی دیوار شرقی شکل صورت فلکی «صلیب ستارگان» را نشان می‌دهد؛ دکمهٔ «نشانه» هم همان را دارد.',
    '✨ وقتی ستاره‌ها دقیقاً مطابق نقشه باشند، اتاق خودبه‌خود باز می‌شود.',
  ];

  return (
    <RoomFrame
      room={10}
      state={{ stars, solved: team.run.room10.solved }}
      onAction={onAction}
      apiRef={apiRef}
      clue={clue}
      help={help}
      debug={debug}
      chips={
        <>
          <span className="hud-chip">
            ✦ ستاره‌های روشن: <strong>{faDigits(lit)}</strong> از {faDigits(9)}
          </span>
          <span className="hud-chip">🎯 ستاره‌های لازم: {faDigits(TARGET_COUNT)}</span>
          <span className="hud-chip chip-hint">
            🌌 روی ستاره‌های تخته کلیک کن تا شکل «صلیب ستارگان» ساخته شود
          </span>
        </>
      }
    />
  );
}
