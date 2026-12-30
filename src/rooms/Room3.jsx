import { ROOMS } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';

const ROOM = ROOMS[3];

function MiniRule() {
  return (
    <div className="plus-diagram" aria-hidden="true">
      <span className="dim" />
      <span className="hot">✕</span>
      <span className="dim" />
      <span className="hot">✕</span>
      <span className="hot center">✕</span>
      <span className="hot">✕</span>
      <span className="dim" />
      <span className="hot">✕</span>
      <span className="dim" />
    </div>
  );
}

export default function Room3({ team, send }) {
  const { lights, clicks } = team.run.room3;
  const litCount = lights.filter(Boolean).length;

  return (
    <div className="room room3 room-in">
      <header className="room-head">
        <div className="room-head-icon" aria-hidden="true">
          {ROOM.icon}
        </div>
        <div>
          <div className="room-step">
            اتاق {faDigits(3)} از {faDigits(4)}
          </div>
          <h2 className="room-title">{ROOM.name}</h2>
          <p className="room-goal">🎯 {ROOM.goal}</p>
        </div>
      </header>
      <p className="room-intro">{ROOM.intro}</p>

      <div className="room3-layout">
        <section className="lamp-stage card">
          <div className="lamp-grid" role="group" aria-label="شبکهٔ ۳ در ۳ چراغ‌ها">
            {lights.map((on, i) => (
              <button
                key={i}
                type="button"
                className={`lamp ${on ? 'on' : 'off'}`}
                aria-pressed={on}
                aria-label={`چراغ ${faDigits(i + 1)} — ${on ? 'روشن' : 'خاموش'}`}
                onClick={() => send({ type: 'room3:click', index: i })}
              >
                <span className="lamp-bulb" aria-hidden="true" />
                <span className="lamp-index" aria-hidden="true">
                  {faDigits(i + 1)}
                </span>
              </button>
            ))}
          </div>
          <div className="lamp-readout">
            <span>
              💡 چراغ‌های روشن: <strong>{faDigits(litCount)}</strong>
            </span>
            <span>
              🖱️ تعداد کلیک‌ها: <strong>{faDigits(clicks)}</strong>
            </span>
          </div>
        </section>

        <section className="room3-side">
          <div className="rule-card card">
            <h3 className="section-title">⚙️ قانون چراغ‌ها</h3>
            <MiniRule />
            <p>
              با لمس هر خانه، خودش و خانه‌های بالا، پایین، چپ و راستش (در صورت وجود) هم‌زمان تغییر حالت
              می‌دهند. هدف: خاموش کردن همهٔ چراغ‌ها.
            </p>
          </div>
          <div className="hint-box">
            <strong>💡 راهنما:</strong> {ROOM.hint}
          </div>
        </section>
      </div>
    </div>
  );
}
