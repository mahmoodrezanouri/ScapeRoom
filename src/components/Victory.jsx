import { useState } from 'react';
import { ROOM_ORDER, VICTORY_TEXT } from '../../shared/content.js';
import { faDigits, formatTime } from '../lib/format.js';
import Scoreboard from './Scoreboard.jsx';
import { ConfirmDialog } from './ui.jsx';

const CONFETTI_COLORS = ['#f5b942', '#8b5cf6', '#2dd4bf', '#fb7185', '#60a5fa', '#34d399'];
const CONFETTI = Array.from({ length: 28 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: ((i * 53) % 30) / 10,
  duration: 3.2 + ((i * 29) % 25) / 10,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  rotate: (i * 47) % 360,
  size: 6 + (i % 5) * 2,
}));

export default function Victory({ team, lobby, clientId, send, nowOffsetRef }) {
  const [confirmLeave, setConfirmLeave] = useState(false);
  const isLeader = team.leaderId === clientId;
  const leader = team.members.find((m) => m.id === team.leaderId);
  const { room3 } = team.run;
  const totalAttempts = ROOM_ORDER.reduce(
    (sum, n) => sum + (team.run[`room${n}`]?.attempts || 0),
    0
  );

  return (
    <div className="page victory-page">
      <div className="confetti" aria-hidden="true">
        {CONFETTI.map((c, i) => (
          <span
            key={i}
            style={{
              left: `${c.left}%`,
              animationDelay: `${c.delay}s`,
              animationDuration: `${c.duration}s`,
              background: c.color,
              width: c.size,
              height: c.size * 1.6,
              transform: `rotate(${c.rotate}deg)`,
            }}
          />
        ))}
      </div>

      <section className="victory-hero room-in">
        <div className="victory-emoji" aria-hidden="true">
          🎉
        </div>
        <h1 className="victory-title">{VICTORY_TEXT.title}</h1>
        <p className="victory-sub">{VICTORY_TEXT.subtitle}</p>

        <div className="victory-team">
          تیم <strong>{team.name}</strong>
        </div>
        <div className="victory-time" dir="ltr">
          {formatTime(team.elapsedMs)}
        </div>
        <div className="victory-time-label">زمان فرار</div>

        <div className="victory-stats">
          <div className="stat-card">
            <span className="stat-value">{faDigits(team.members.length)}</span>
            <span className="stat-label">عضو تیم</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{faDigits(room3.clicks)}</span>
            <span className="stat-label">کلیک چراغ‌ها</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{faDigits(totalAttempts)}</span>
            <span className="stat-label">تلاش در اتاق‌ها</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{faDigits(team.run.room14?.attempts || 0)}</span>
            <span className="stat-label">تلاش ناموفق در دروازه</span>
          </div>
        </div>

        <div className="victory-actions">
          {isLeader ? (
            <button type="button" className="btn primary big" onClick={() => send({ type: 'team:restart' })}>
              🔄 بازی دوباره با همین تیم
            </button>
          ) : (
            <p className="waiting-note">
              منتظر تصمیم <strong>{leader?.name || 'سرگروه'}</strong> برای بازی دوباره باش…
            </p>
          )}
          <button type="button" className="btn ghost" onClick={() => setConfirmLeave(true)}>
            خروج از تیم و بازگشت به لابی
          </button>
        </div>
      </section>

      <Scoreboard lobby={lobby} nowOffsetRef={nowOffsetRef} highlightTeamId={team.id} />

      {confirmLeave && (
        <ConfirmDialog
          title="تیم را ترک می‌کنی؟"
          message="نتیجهٔ تیم در تالار افتخارات باقی می‌ماند و تو به لابی برمی‌گردی."
          confirmLabel="بله، خارج شو"
          onConfirm={() => {
            setConfirmLeave(false);
            send({ type: 'team:leave' });
          }}
          onCancel={() => setConfirmLeave(false)}
        />
      )}
    </div>
  );
}
