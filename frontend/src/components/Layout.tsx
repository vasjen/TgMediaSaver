import { NavLink, Outlet, useOutletContext } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { LayoutDashboard, Settings, Users, Play, BarChart3 } from 'lucide-react';
import { parserApi } from '../api/client';
import { useI18n } from '../i18n';

type ParserStatus = { isRunning: boolean; currentSessionId: string | null };

export function useParserStatus() {
  return useOutletContext<ParserStatus>();
}

export default function Layout() {
  const { t } = useI18n();
  const [parserStatus, setParserStatus] = useState<ParserStatus>({
    isRunning: false,
    currentSessionId: null,
  });

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await parserApi.getStatus();
        setParserStatus(res.data);
      } catch {}
    };
    fetchStatus();
    const timer = setInterval(fetchStatus, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <h1>🎵 TgMusicBot</h1>
          <p>Telegram Music Downloader</p>
        </div>

        <nav className="sidebar-nav">
          <span className="nav-section">{t.nav.dashboard}</span>
          <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <LayoutDashboard className="icon" /> {t.nav.dashboard}
          </NavLink>

          <span className="nav-section">{t.nav.settings}</span>
          <NavLink to="/settings" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <Settings className="icon" /> {t.nav.settings}
          </NavLink>
          <NavLink to="/communities" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <Users className="icon" /> {t.nav.communities}
          </NavLink>
          <NavLink to="/parser" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <Play className="icon" /> {t.nav.parser}
          </NavLink>

          <span className="nav-section">{t.nav.reports}</span>
          <NavLink to="/reports" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <BarChart3 className="icon" /> {t.nav.reports}
          </NavLink>
        </nav>

        <div className="sidebar-status">
          <div className={`status-badge ${parserStatus.isRunning ? 'running' : 'idle'}`}>
            <span className="status-dot" />
            {parserStatus.isRunning ? t.nav.parserRunning : t.nav.parserIdle}
          </div>
        </div>
      </aside>

      <main className="main-content">
        <Outlet context={parserStatus} />
      </main>
    </div>
  );
}
