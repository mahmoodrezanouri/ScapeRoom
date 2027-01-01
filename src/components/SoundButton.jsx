import { useEffect, useState } from 'react';
import {
  enterRoom,
  leaveRoom,
  isSoundEnabled,
  setSoundEnabled,
  subscribeSound,
  unlockAudio,
} from '../lib/sound.js';

export default function SoundButton({ room }) {
  const [on, setOn] = useState(() => isSoundEnabled());

  useEffect(() => subscribeSound(setOn), []);

  useEffect(() => {
    enterRoom(room);
    return () => leaveRoom(room);
  }, [room]);

  const toggle = () => {
    unlockAudio();
    setSoundEnabled(!isSoundEnabled());
  };

  return (
    <button
      type="button"
      className={`hud-btn sound-btn ${on ? 'is-on' : ''}`}
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? 'خاموش کردن صدای محیط' : 'روشن کردن صدای محیط'}
      title="صدای محیط و جلوه‌های تعاملی اتاق"
    >
      <span aria-hidden="true">{on ? '🔊' : '🔇'}</span>
      <span className="sound-eq" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </button>
  );
}
