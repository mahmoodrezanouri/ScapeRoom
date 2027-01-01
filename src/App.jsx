import { useCallback, useEffect, useRef, useState } from 'react';
import Lobby from './components/Lobby.jsx';
import WaitingRoom from './components/WaitingRoom.jsx';
import GameShell from './components/GameShell.jsx';
import Victory from './components/Victory.jsx';
import { Spinner, Toast } from './components/ui.jsx';

const NAME_KEY = 'escape-house:name';

export default function App() {
  const [conn, setConn] = useState('connecting'); // connecting | open | closed
  const [lobby, setLobby] = useState(null);
  const [team, setTeam] = useState(null);
  const [clientId, setClientId] = useState(null);
  const [inviteUrls, setInviteUrls] = useState([]);
  const [toast, setToast] = useState(null);
  const [retryKey, setRetryKey] = useState(0);
  const [playerName, setPlayerName] = useState(() => {
    try {
      return localStorage.getItem(NAME_KEY) || '';
    } catch {
      return '';
    }
  });

  const wsRef = useRef(null);
  const voiceBusRef = useRef(null);
  const toastTimer = useRef(null);
  const toastSeq = useRef(0);
  const nowOffsetRef = useRef(0);
  const hadDisconnect = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(NAME_KEY, playerName);
    } catch {
      // ignore
    }
  }, [playerName]);

  const showToast = useCallback((text, tone = 'error') => {
    toastSeq.current += 1;
    setToast({ id: toastSeq.current, text, tone });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3600);
  }, []);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const send = useCallback(
    (msg, opts) => {
      const silent = Boolean(opts && opts.silent);
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        if (!silent) showToast('اتصال به سرور برقرار نیست؛ چند لحظه صبر کن.', 'error');
        return false;
      }
      try {
        ws.send(JSON.stringify(msg));
        return true;
      } catch {
        if (!silent) showToast('ارسال پیام ناموفق بود.', 'error');
        return false;
      }
    },
    [showToast]
  );

  useEffect(() => {
    let disposed = false;
    let attempt = 0;
    let retryTimer = null;

    const handleMessage = (msg) => {
      if (!msg || typeof msg.type !== 'string') return;
      if (typeof msg.now === 'number') nowOffsetRef.current = msg.now - Date.now();

      switch (msg.type) {
        case 'welcome':
          setClientId(msg.clientId);
          if (Array.isArray(msg.urls) && msg.urls.length > 0) setInviteUrls(msg.urls);
          if (hadDisconnect.current) {
            hadDisconnect.current = false;
            showToast('اتصال دوباره برقرار شد ✅', 'success');
          }
          break;
        case 'lobby':
          setLobby(msg);
          break;
        case 'team':
          setTeam(msg.team);
          break;
        case 'left':
          setTeam(null);
          break;
        case 'error':
          showToast(msg.message, 'error');
          break;
        case 'voice:roster':
        case 'voice:signal':
          voiceBusRef.current?.(msg);
          break;
        default:
          break;
      }
    };

    const connect = () => {
      if (disposed) return;
      setConn('connecting');
      const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
      let ws;
      try {
        ws = new WebSocket(`${proto}://${window.location.host}/ws`);
      } catch {
        ws = null;
      }
      wsRef.current = ws;

      if (!ws) {
        setConn('closed');
        retryTimer = setTimeout(connect, 1500);
        return;
      }

      ws.onopen = () => {
        if (disposed || wsRef.current !== ws) return;
        attempt = 0;
        setConn('open');
      };
      ws.onmessage = (event) => {
        if (wsRef.current !== ws) return;
        try {
          handleMessage(JSON.parse(event.data));
        } catch {
          // پیام نامعتبر نادیده گرفته می‌شود
        }
      };
      ws.onclose = () => {
        if (wsRef.current !== ws) return;
        wsRef.current = null;
        if (disposed) return;
        hadDisconnect.current = true;
        setConn('closed');
        setTeam(null);
        const delay = Math.min(5000, Math.round(700 * Math.pow(1.5, attempt)));
        attempt = Math.min(attempt + 1, 6);
        retryTimer = setTimeout(connect, delay);
      };
      ws.onerror = () => {
        // رویداد close بعد از آن صدا زده می‌شود
      };
    };

    connect();

    return () => {
      disposed = true;
      clearTimeout(retryTimer);
      const ws = wsRef.current;
      wsRef.current = null;
      if (ws) {
        ws.onopen = null;
        ws.onmessage = null;
        ws.onclose = null;
        ws.onerror = null;
        try {
          ws.close();
        } catch {
          // ignore
        }
      }
    };
  }, [retryKey, showToast]);

  let content;
  if (conn !== 'open') {
    content = (
      <div className="splash">
        <div className="splash-icon" aria-hidden="true">
          🏚️
        </div>
        <h1 className="splash-title">خانهٔ معما</h1>
        <Spinner label={conn === 'connecting' ? 'در حال اتصال به سرور…' : 'اتصال قطع شد؛ در حال تلاش دوباره…'} />
        {conn === 'closed' && (
          <button type="button" className="btn ghost" onClick={() => setRetryKey((k) => k + 1)}>
            تلاش دوباره
          </button>
        )}
      </div>
    );
  } else if (!lobby) {
    content = (
      <div className="splash">
        <Spinner label="در حال گرفتن وضعیت بازی…" />
      </div>
    );
  } else if (!team) {
    content = (
      <Lobby
        lobby={lobby}
        send={send}
        showToast={showToast}
        playerName={playerName}
        setPlayerName={setPlayerName}
        inviteUrls={inviteUrls}
        nowOffsetRef={nowOffsetRef}
      />
    );
  } else if (team.status === 'waiting') {
    content = (
      <WaitingRoom
        team={team}
        lobby={lobby}
        clientId={clientId}
        send={send}
        showToast={showToast}
        inviteUrls={inviteUrls}
        nowOffsetRef={nowOffsetRef}
      />
    );
  } else if (team.status === 'escaped') {
    content = (
      <Victory
        team={team}
        lobby={lobby}
        clientId={clientId}
        send={send}
        nowOffsetRef={nowOffsetRef}
      />
    );
  } else {
    content = (
      <GameShell
        team={team}
        clientId={clientId}
        send={send}
        nowOffsetRef={nowOffsetRef}
        showToast={showToast}
        voiceBusRef={voiceBusRef}
      />
    );
  }

  return (
    <div className="app">
      <div className="bg-orbs" aria-hidden="true">
        <span className="orb orb-1" />
        <span className="orb orb-2" />
        <span className="orb orb-3" />
      </div>
      <div className="app-content">{content}</div>
      <Toast toast={toast} />
    </div>
  );
}
