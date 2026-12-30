export default function InviteBox({ urls, showToast }) {
  const list = urls && urls.length > 0 ? urls : [window.location.origin];
  const primary = list[0];

  const copy = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(primary);
      } else {
        const ta = document.createElement('textarea');
        ta.value = primary;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        if (!ok) throw new Error('copy failed');
      }
      showToast('لینک بازی کپی شد ✅', 'success');
    } catch {
      showToast('کپی نشد؛ لینک را دستی بردار.', 'error');
    }
  };

  return (
    <div className="invite-box">
      <div className="invite-text">
        <span className="invite-label">🌐 آدرس بازی برای دوستان در همین شبکه:</span>
        <div className="invite-urls">
          {list.map((u) => (
            <code key={u} dir="ltr">
              {u}
            </code>
          ))}
        </div>
      </div>
      <button type="button" className="btn primary small" onClick={copy}>
        📋 کپی لینک
      </button>
    </div>
  );
}
