import { useEffect, useRef, useState } from 'react';
import { createAmbience } from '../lib/ambience.js';

export default function SoundButton({ room }) {
  const [on, setOn] = useState(false);
  const audioRef = useRef(null);

  useEffect(
    () => () => {
      audioRef.current?.stop();
      audioRef.current = null;
    },
    []
  );

  const toggle = () => {
    if (on) {
      audioRef.current?.stop();
      audioRef.current = null;
      setOn(false);
      return;
    }
    try {
      const audio = createAmbience(room);
      if (!audio) return;
      audioRef.current = audio;
      setOn(true);
    } catch {
      setOn(false);
    }
  };

  return (
    <button
      type="button"
      className={`hud-btn sound-btn ${on ? 'is-on' : ''}`}
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? 'خاموش کردن صدای محیط' : 'روشن کردن صدای محیط'}
      title="صدای محیط اتاق"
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
