import { useEffect, useRef, useState } from 'react';
import { ROOMS, ROOM_ORDER } from '../../shared/content.js';
import { faDigits, formatTime } from '../lib/format.js';
import { useVoice } from '../lib/useVoice.js';
import ActivityFeed from './ActivityFeed.jsx';
import { ConfirmDialog } from './ui.jsx';
import Room1 from '../rooms/Room1.jsx';
import Room2 from '../rooms/Room2.jsx';
import Room3 from '../rooms/Room3.jsx';
import Room4 from '../rooms/Room4.jsx';
import Room5 from '../rooms/Room5.jsx';
import Room6 from '../rooms/Room6.jsx';
import Room7 from '../rooms/Room7.jsx';
import Room8 from '../rooms/Room8.jsx';
import Room9 from '../rooms/Room9.jsx';
import Room10 from '../rooms/Room10.jsx';
import Room11 from '../rooms/Room11.jsx';
import Room12 from '../rooms/Room12.jsx';
import Room13 from '../rooms/Room13.jsx';
import Room14 from '../rooms/Room14.jsx';

const ROOM_COMPONENTS = {
  1: Room1,
  2: Room2,
  3: Room3,
  4: Room4,
  5: Room5,
  6: Room6,
  7: Room7,
  8: Room8,
  9: Room9,
  10: Room10,
  11: Room11,
  12: Room12,
  13: Room13,
  14: Room14,
};

function useElapsed(team, nowOffsetRef) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (team.status !== 'playing') return undefined;
    const id = setInterval(() => setTick((t) => t + 1), 250);
    return () => clearInterval(id);
  }, [team.status]);

  if (team.status === 'escaped') return team.elapsedMs ?? 0;
  if (!team.startAt) return 0;
  return Math.max(0, Date.now() + (nowOffsetRef.current || 0) - team.startAt);
}

export default function GameShell({ team, clientId, send, nowOffsetRef, showToast, voiceBusRef }) {
  const [confirmLeave, setConfirmLeave] = useState(false);
  const elapsed = useElapsed(team, nowOffsetRef);
  const CurrentRoom = ROOM_COMPONENTS[team.room];
  const stepperRef = useRef(null);
  const voice = useVoice({ team, clientId, send, busRef: voiceBusRef, showToast });
  const speakingSet = new Set(voice.speaking);

  useEffect(() => {
    const el = stepperRef.current?.querySelector('.step.current');
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest', inline: 'center' });
    }
  }, [team.room]);

  return (
    <div className="game-shell">
      <header className="topbar">
        <div className="topbar-team">
          <span className="topbar-logo" aria-hidden="true">
            🏚️
          </span>
          <div className="topbar-team-text">
            <span className="topbar-label">تیم</span>
            <strong className="topbar-name">{team.name}</strong>
          </div>
        </div>

        <ol className="stepper" aria-label="مراحل خانه" ref={stepperRef}>
          {ROOM_ORDER.map((r) => {
            const state = r < team.room ? 'done' : r === team.room ? 'current' : 'todo';
            return (
              <li key={r} className={`step ${state}`} title={ROOMS[r].name}>
                <span className="step-dot" aria-hidden="true">
                  {state === 'done' ? '✓' : ROOMS[r].icon}
                </span>
                <span className="step-label">{ROOMS[r].name}</span>
              </li>
            );
          })}
        </ol>

        <div className="topbar-actions">
          <div className="timer" title="زمان سپری‌شده از شروع بازی">
            <span className="timer-icon" aria-hidden="true">
              ⏱️
            </span>
            <span className="timer-value" dir="ltr">
              {formatTime(elapsed)}
            </span>
          </div>
          <div className="voice-controls" aria-label="مکالمهٔ صوتی تیم">
            {voice.joined ? (
              <>
                <button
                  type="button"
                  data-voice="mute"
                  className={`btn small voice-btn ${voice.muted ? 'muted' : 'live'}`}
                  onClick={voice.toggleMute}
                  title={voice.muted ? 'روشن کردن میکروفن' : 'خاموش کردن میکروفن'}
                  aria-pressed={voice.muted}
                >
                  {voice.muted ? '🔇 خاموش' : '🎙️ صحبت'}
                </button>
                <button
                  type="button"
                  data-voice="leave"
                  className="btn ghost small"
                  onClick={voice.leave}
                  title="قطع مکالمهٔ صوتی"
                >
                  📞 قطع
                </button>
              </>
            ) : (
              <button
                type="button"
                data-voice="join"
                className="btn ghost small"
                onClick={voice.join}
                disabled={voice.busy}
                title="پیوستن به مکالمهٔ صوتی تیم (نیاز به اجازهٔ میکروفن)"
              >
                {voice.busy ? '… در حال اتصال' : '🎙️ مکالمهٔ صوتی'}
              </button>
            )}
          </div>
          <button type="button" className="btn ghost small" onClick={() => setConfirmLeave(true)}>
            🚪 خروج از بازی
          </button>
        </div>
      </header>

      <div className="game-layout">
        <main className="game-main">
          {CurrentRoom ? <CurrentRoom team={team} send={send} lastEvent={team.lastEvent} clientId={clientId} /> : null}
        </main>

        <aside className="game-side">
          <div className="card members-mini">
            <h3 className="side-title">👥 هم‌تیمی‌ها ({team.members.length})</h3>
            <div className="mini-members">
              {team.members.map((m) => {
                const talking = speakingSet.has(m.id);
                return (
                  <span key={m.id} className={`mini-member ${talking ? 'speaking' : ''}`}>
                    <span className="member-dot" style={{ background: m.color }} aria-hidden="true" />
                    {m.name}
                    {m.id === clientId ? ' (شما)' : ''}
                    {m.id === team.leaderId ? ' 👑' : ''}
                    {talking ? (
                      <span className="speak-indicator" aria-label="در حال صحبت">
                        <i />
                        <i />
                        <i />
                      </span>
                    ) : null}
                  </span>
                );
              })}
            </div>
            {voice.joined ? (
              <p className="voice-status" data-voice-status="joined">
                <span className="voice-live-dot" aria-hidden="true" />
                مکالمهٔ صوتی فعال است
                {voice.roster.length > 1 ? ` · ${faDigits(voice.roster.length)} نفر در تماس` : ' · منتظر هم‌تیمی‌ها'}
              </p>
            ) : null}
          </div>
          <ActivityFeed feed={team.feed} />
        </aside>
      </div>

      {confirmLeave && (
        <ConfirmDialog
          title="از بازی خارج می‌شوی؟"
          message="اگر تیم را ترک کنی پیشرفت فعلی‌ات از دست می‌رود و به لابی برمی‌گردی. اگر سرگروه باشی، سرگروهی به عضو بعدی منتقل می‌شود."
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
