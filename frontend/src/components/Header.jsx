// ============================================================
// Header — Brand, live clock, and connection status
// ============================================================

import { useState, useEffect } from 'react';

export default function Header({ connected, reconnecting, onToggleSidebar, sidebarOpen }) {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const timeStr = now.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const dateStr = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  let statusClass = 'disconnected';
  let statusLabel = 'Disconnected';
  if (connected) {
    statusClass = 'connected';
    statusLabel = 'Live';
  } else if (reconnecting) {
    statusClass = 'reconnecting';
    statusLabel = 'Reconnecting';
  }

  return (
    <header className="header dashboard-header-area">
      <div className="header-left">
        <button className="sidebar-toggle" onClick={onToggleSidebar} aria-label="Toggle sidebar">
          <span /><span /><span />
        </button>
        <div className="header-brand">
          <span className="header-logo">📊</span>
          <h1 className="header-title">CryptoFlow Analytics</h1>
        </div>
      </div>

      <div className="header-center">
        {/* Live Clock */}
        <div className="header-clock">
          <span className="header-clock-time">{timeStr}</span>
          <span className="header-clock-date">{dateStr}</span>
        </div>
      </div>

      <div className="header-right">
        {/* Connection Status */}
        <div className="header-status">
          <div className={`connection-status ${statusClass}`}>
            <span className={`status-dot ${statusClass}`} />
            <span>{statusLabel}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
