import { useState } from 'react';
import { HOUSE, ROOMS } from '../../shared/content.js';
import { faDigits } from '../lib/format.js';
import InviteBox from './InviteBox.jsx';
import Scoreboard from './Scoreboard.jsx';

const AVATAR_COLORS = ['#f59e0b', '#22d3ee', '#a78bfa', '#34d399', '#fb7185', '#60a5fa', '#f472b6', '#facc15'];

export default function Lobby({ lobby, send, showToast, playerName, setPlayerName, inviteUrls, nowOffsetRef }) {
  const [teamName, setTeamName] = useState('');
  const [creating, setCreating] = useState(false);

  const teams = lobby?.teams || [];
  const results = lobby?.results || [];
  const maxTeamSize = lobby?.maxTeamSize || HOUSE.maxTeamSize;
  const name = playerName.trim();
  const nameOk = name.length >= 2;

  const requireName = () => {
    if (!nameOk) {
      showToast('اول اسمت را بنویس (حداقل ۲ حرف).', 'error');
      return false;
    }
    return true;
  };

  const handleCreate = (e) => {
    e.preventDefault();
    if (creating) return;
    if (!requireName()) return;
    const tn = teamName.trim();
    if (tn.length < 2) {
      showToast('نام تیم باید حداقل ۲ حرف باشد.', 'error');
      return;
    }
    if (send({ type: 'team:create', playerName: name, teamName: tn })) {
      setCreating(true);
    }
  };

  const handleJoin = (team) => {
    if (!requireName()) return;
    send({ type: 'team:join', teamId: team.id, playerName: name });
  };

  return (
    <div className="page lobby-page">
      <header className="hero">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-icon" aria-hidden="true">
          🏚️
        </div>
        <h1 className="hero-title">{HOUSE.name}</h1>
        <p className="hero-tagline">{HOUSE.tagline}</p>
        <p className="hero-desc">
          چهار اتاق معمایی در انتظار توست. با تیمت هم‌فکر شوید، قفل‌ها را باز کنید و پیش از بقیهٔ تیم‌ها از خانه فرار
          کنید!
        </p>
      </header>

      <div className="lobby-grid">
        <section className="card">
          <div className="step-badge">۱</div>
          <h2 className="card-title">اسمت را بنویس</h2>
          <label className="field-label" htmlFor="player-name">
            نام بازیکن
          </label>
          <input
            id="player-name"
            className="input"
            type="text"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="مثلاً: علی"
            maxLength={lobby?.maxPlayerName || 20}
            autoComplete="nickname"
          />

          <div className="divider" />

          <div className="step-badge">۲</div>
          <h2 className="card-title">تیم جدید بساز</h2>
          <p className="card-hint">تو سرگروه می‌شوی و بازی را شروع می‌کنی. بعداً دوستانت می‌توانند به تیم بپیوندند.</p>
          <form className="inline-form" onSubmit={handleCreate}>
            <input
              className="input"
              type="text"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="نام تیم (مثلاً: عقاب‌ها)"
              maxLength={lobby?.maxTeamName || 26}
              aria-label="نام تیم"
            />
            <button type="submit" className="btn primary" disabled={creating}>
              {creating ? 'در حال ساخت…' : 'ساخت تیم'}
            </button>
          </form>
        </section>

        <section className="card teams-card">
          <div className="step-badge">یا</div>
          <h2 className="card-title">به یک تیم بپیوند</h2>
          <p className="card-hint">تیمت را انتخاب کن و با هم‌تیمی‌هایت وارد خانهٔ معما شوید.</p>

          {teams.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon" aria-hidden="true">
                🛋️
              </div>
              <p>هنوز هیچ تیمی ساخته نشده است.</p>
              <p className="muted">اولین تیم را بساز و بازی را شروع کن!</p>
            </div>
          ) : (
            <ul className="team-list">
              {teams.map((t, index) => {
                const full = t.memberCount >= maxTeamSize;
                const isPlaying = t.status === 'playing';
                const roomName = isPlaying ? ROOMS[t.room]?.name : null;
                return (
                  <li key={t.id} className="team-row">
                    <span
                      className="team-avatar"
                      style={{ background: AVATAR_COLORS[index % AVATAR_COLORS.length] }}
                      aria-hidden="true"
                    >
                      {t.name.slice(0, 1)}
                    </span>
                    <div className="team-info">
                      <span className="team-name">{t.name}</span>
                      <span className="team-meta">
                        <span className={`status-pill ${isPlaying ? 'playing' : 'waiting'}`}>
                          {isPlaying ? (
                            <>
                              <span className="live-dot" /> در حال بازی · اتاق {faDigits(t.room)} ({roomName})
                            </>
                          ) : (
                            'در انتظار شروع'
                          )}
                        </span>
                        <span className="member-count">
                          👥 {faDigits(t.memberCount)} از {faDigits(maxTeamSize)}
                        </span>
                      </span>
                    </div>
                    <button
                      type="button"
                      className={`btn ${isPlaying ? 'ghost' : 'primary'} small`}
                      onClick={() => handleJoin(t)}
                      disabled={full}
                      title={full ? 'ظرفیت این تیم پر است' : ''}
                    >
                      {full ? 'پر است' : isPlaying ? 'پیوستن و همیاری' : 'پیوستن'}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <InviteBox urls={inviteUrls} showToast={showToast} />
        </section>
      </div>

      <div className="howto-grid">
        <div className="howto-card">
          <span className="howto-icon">🧩</span>
          <strong>۴ اتاق معمایی</strong>
          <span>قفل رمزدار، کلیدهای برق، چراغ‌های جادویی و دروازهٔ خروج</span>
        </div>
        <div className="howto-card">
          <span className="howto-icon">🤝</span>
          <strong>تیمی تا {faDigits(maxTeamSize)} نفر</strong>
          <span>هم‌تیمی‌ها از دستگاه‌های خودشان وارد همان اتاق می‌شوند</span>
        </div>
        <div className="howto-card">
          <span className="howto-icon">⏱️</span>
          <strong>رقابت با تیم‌های دیگر</strong>
          <span>هر تیم زودتر از خانه فرار کند، قهرمان است</span>
        </div>
      </div>

      {(teams.length > 0 || results.length > 0) && (
        <Scoreboard lobby={lobby} nowOffsetRef={nowOffsetRef} />
      )}

      <footer className="page-footer">ساخته‌شده با React و WebSocket · برای بازی روی شبکهٔ محلی</footer>
    </div>
  );
}
