import { ROOMS } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';
import RoomScene from './Scene.jsx';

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
  const litRatio = (litCount / 9).toFixed(3);

  return (
    <RoomScene
      room={3}
      icon={ROOM.icon}
      name={ROOM.name}
      goal={ROOM.goal}
      intro={ROOM.intro}
      img="/rooms/room3.jpg"
      seed={3}
      dust={26}
      vars={{ '--lit': litRatio }}
    >
      <div className="r3-stage">
        <section className="lamp-stage" aria-label="چراغ‌های دیواری اتاق نور">
          <div className="lamp-wall">
            <div className="lamp-wall-head">
              <span aria-hidden="true">💡</span>
              <span>چراغ‌های دیواری</span>
              <span className="lamp-wall-count">
                {faDigits(litCount)} از {faDigits(9)} روشن
              </span>
            </div>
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
            <div className="lamp-wall-foot" aria-hidden="true" />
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
          <div className="rule-card rule-board">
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
    </RoomScene>
  );
}
