import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Square, Music, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import { parserApi, reportsApi } from '../api/client';
import { useParserStatus } from '../components/Layout';
import { useI18n } from '../i18n';

export default function Dashboard() {
  const { t } = useI18n();
  const parserStatus = useParserStatus();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const statsRes = await reportsApi.getStats();
        setStats(statsRes.data);
      } catch {}
      setLoading(false);
    };
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, []);

  const handleParserToggle = async () => {
    setActionLoading(true);
    try {
      if (parserStatus.isRunning) {
        await parserApi.stop();
      } else {
        await parserApi.start();
      }
    } catch (e: any) {
      alert(e.response?.data?.error || t.common.error);
    }
    setActionLoading(false);
  };

  return (
    <>
      <div className="page-header">
        <h2>{t.dashboard.title}</h2>
        <p>{t.dashboard.subtitle}</p>
      </div>

      <div className="page-body">
        <div className="grid-4 mb-4">
          <div className="card">
            <div className="card-title"><Music size={14} /> {t.dashboard.totalTracks}</div>
            <div className="stat-value">{loading ? '—' : (stats?.totalTracks ?? 0)}</div>
            <div className="stat-sub">{t.dashboard.downloaded}</div>
          </div>
          <div className="card">
            <div className="card-title"><CheckCircle size={14} /> {t.dashboard.runs}</div>
            <div className="stat-value">{loading ? '—' : (stats?.totalRuns ?? 0)}</div>
            <div className="stat-sub">{t.dashboard.successful}: {stats?.successRuns ?? 0}</div>
          </div>
          <div className="card">
            <div className="card-title"><AlertCircle size={14} /> {t.dashboard.errors}</div>
            <div className="stat-value" style={{ color: stats?.failedRuns > 0 ? 'var(--danger)' : 'inherit' }}>
              {loading ? '—' : (stats?.failedRuns ?? 0)}
            </div>
            <div className="stat-sub">{t.dashboard.failedSessions}</div>
          </div>
          <div className="card">
            <div className="card-title"><Clock size={14} /> {t.dashboard.lastRun}</div>
            <div className="stat-value" style={{ fontSize: 18 }}>
              {loading ? '—' : stats?.lastRunAt
                ? new Date(stats.lastRunAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
                : t.dashboard.neverRan}
            </div>
            <div className="stat-sub">
              {stats?.lastRunStatus && (
                <span className={`badge badge-${
                  stats.lastRunStatus === 'Completed' ? 'success' :
                  stats.lastRunStatus === 'Failed' ? 'danger' : 'muted'
                }`}>{stats.lastRunStatus}</span>
              )}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="section-header">
            <span className="section-title">{t.dashboard.parserControl}</span>
            <span className={`badge badge-${parserStatus.isRunning ? 'success' : 'muted'}`}>
              {parserStatus.isRunning ? '● Running' : '○ Idle'}
            </span>
          </div>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>
            {parserStatus.isRunning
              ? t.dashboard.parserRunning.replace('{id}', parserStatus.currentSessionId?.slice(-6) ?? '')
              : t.dashboard.parserIdle}
          </p>
          <div className="flex gap-2">
            <button
              className={`btn ${parserStatus.isRunning ? 'btn-danger' : 'btn-success'}`}
              onClick={handleParserToggle}
              disabled={actionLoading}
            >
              {actionLoading
                ? <span className="spinner" />
                : parserStatus.isRunning ? <Square size={15} /> : <Play size={15} />}
              {parserStatus.isRunning ? t.dashboard.stop : t.dashboard.start}
            </button>
            <Link to="/parser" className="btn btn-ghost">{t.dashboard.details}</Link>
          </div>
        </div>
      </div>
    </>
  );
}
