import { useCallback, useMemo, useRef } from 'react';
import { ROOM14_POEM, ROOM14_RUNES } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';
import { RoomFrame, useWrongFeedback } from './roomKit.jsx';

const BY_ID = Object.fromEntries(ROOM14_RUNES.map((r) => [r.id, r]));

export default function Room14({ team, send, lastEvent }) {
  const apiRef = useRef(null);
  const shake = useWrongFeedback(lastEvent, 'r14-wrong', apiRef);

  const press = useCallback(
    (id) => {
      if ((team.run.room14.progress || []).includes(id)) return;
      send({ type: 'room14:press', id });
    },
    [send, team]
  );

  const onAction = useCallback(
    (type, payload) => {
      if (type === 'rune') press(payload);
    },
    [press]
  );

  const debug = useMemo(() => ({ press }), [press]);
  const { progress, attempts } = team.run.room14;

  const clue = useMemo(
    () => ({
      title: 'لوح سنگی دروازهٔ ستارگان',
      icon: '📜',
      poem: ROOM14_POEM,
      hint: 'هر مصرع شعر، نام یک رون روی پایه‌هاست؛ به ترتیب مصرع‌ها رون‌ها را لمس کن.',
    }),
    []
  );

  const help = [
    '✦ پنج سنگ رون روی پایه‌ها دور دروازهٔ ستارگان چیده شده‌اند؛ روی هر رون کلیک کن تا فعال شود.',
    '📜 لوح سنگی روی دیوار غربی شعری دارد که ترتیب درست رون‌ها را در چهار مصرع پنهان کرده است.',
    '⚡ هر رون فقط یک بار در هر تلاش انتخاب می‌شود و رون‌های فعال درخشان می‌مانند.',
    '🌀 اگر ترتیب اشتباه شود رون‌ها خاموش می‌شوند؛ ترتیب درست دروازه را باز می‌کند و فرار را کامل می‌کند!',
  ];

  return (
    <RoomFrame
      room={14}
      state={{ progress, solved: team.run.room14.solved, attempts }}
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
              ✦ {progress.map((id) => `${BY_ID[id]?.icon || ''} ${BY_ID[id]?.name || id}`).join(' ← ')}
            </span>
          )}
          {attempts > 0 && (
            <span className="hud-chip">تلاش‌های ناموفق: {faDigits(attempts)}</span>
          )}
          <span className="hud-chip chip-hint">
            🌀 رمز دروازه در لوح شعر است — رون‌ها را به ترتیب مصرع‌ها لمس کن
          </span>
        </>
      }
    />
  );
}
