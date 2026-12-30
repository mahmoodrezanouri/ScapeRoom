import { useState } from 'react';
import { HOUSE, ROOMS, ROOM_ORDER } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';
import InviteBox from './InviteBox.jsx';
import Scoreboard from './Scoreboard.jsx';
import { ConfirmDialog } from './ui.jsx';

export default function WaitingRoom({ team, lobby, clientId, send, showToast, inviteUrls, nowOffsetRef }) {
  const [confirmLeave, setConfirmLeave] = useState(false);
  const isLeader = team.leaderId === clientId;
  const leader = team.members.find((m) => m.id === team.leaderId);
  const max = lobby?.maxTeamSize || HOUSE.maxTeamSize;

  return (
    <div className="page waiting-page">
      <section className="card waiting-card room-in">
        <div className="waiting-badge">اتاق انتظار</div>
        <h1 className="waiting-team-name">{team.name}</h1>
        <p className="waiting-sub">خانهٔ معما آماده است؛ به‌محض شروع سرگروه، درِ ورودی باز می‌شود.</p>

        <div className="members-block">
          <h3 className="section-title">
            👥 اعضای تیم <span className="muted">({faDigits(team.members.length)} از {faDigits(max)})</span>
          </h3>
          <ul className="member-chips">
            {team.members.map((m) => (
              <li key={m.id} className={`member-chip ${m.id === team.leaderId ? 'is-leader' : ''}`}>
                <span className="member-dot" style={{ background: m.color }} aria-hidden="true" />
                <span className="member-name">{m.name}</span>
                {m.id === clientId && <span className="you-tag">(شما)</span>}
                {m.id === team.leaderId && <span className="leader-tag">👑 سرگروه</span>}
              </li>
            ))}
          </ul>
        </div>

        <div className="rooms-preview">
          {ROOM_ORDER.map((r) => (
            <div key={r} className="preview-room">
              <span className="preview-icon" aria-hidden="true">
                {ROOMS[r].icon}
              </span>
              <span className="preview-name">{ROOMS[r].name}</span>
              <span className="preview-goal">{ROOMS[r].goal}</span>
            </div>
          ))}
        </div>

        <InviteBox urls={inviteUrls} showToast={showToast} />

        <div className="waiting-actions">
          {isLeader ? (
            <>
              <button type="button" className="btn primary big pulse-ready" onClick={() => send({ type: 'team:start' })}>
                🚀 شروع بازی
              </button>
              <p className="muted small-note">با شروع بازی، زمان‌سنج تیم روشن می‌شود و همهٔ اعضا وارد اتاق اول می‌شوند.</p>
            </>
          ) : (
            <div className="waiting-note">
              <span className="waiting-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              منتظر شروع بازی توسط <strong>{leader?.name || 'سرگروه'}</strong> باش…
            </div>
          )}
        </div>

        <button type="button" className="btn ghost small leave-btn" onClick={() => setConfirmLeave(true)}>
          ترک تیم
        </button>
      </section>

      <Scoreboard lobby={lobby} nowOffsetRef={nowOffsetRef} highlightTeamId={team.id} />

      {confirmLeave && (
        <ConfirmDialog
          title="از تیم خارج می‌شوی؟"
          message="اگر تیم را ترک کنی به لابی برمی‌گردی. اگر سرگروه باشی، سرگروهی به عضو بعدی منتقل می‌شود."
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
