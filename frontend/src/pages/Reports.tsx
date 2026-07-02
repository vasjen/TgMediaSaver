import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Music } from 'lucide-react';
import { reportsApi } from '../api/client';
import { useI18n } from '../i18n';

export default function Reports() {
  const { t, lang } = useI18n();
  const [sessions, setSessions] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, total: 0, pages: 1 });
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [sessionDetail, setSessionDetail] = useState<Record<string, any>>({});
  const [filterStatus, setFilterStatus] = useState('');

  const locale = lang === 'ru' ? 'ru' : 'en';

  const STATUS_MAP: Record<string, { label: string; cls: string }> = {
    Completed: { label: t.reports.statusCompleted, cls: 'badge-success' },
    Failed: { label: t.reports.statusFailed, cls: 'badge-danger' },
    Running: { label: t.reports.statusRunning, cls: 'badge-info' },
    Cancelled: { label: t.reports.statusCancelled, cls: 'badge-warning' },
  };

  const load = async (page = 1) => {
    setLoading(true);
    try {
      const [sessRes, statsRes] = await Promise.all([
        reportsApi.getSessions(page, 20, filterStatus || undefined),
        reportsApi.getStats(),
      ]);
      setSessions(sessRes.data.data);
      setPagination(sessRes.data.pagination);
      setStats(statsRes.data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(1); }, [filterStatus]);

  const toggleExpand = async (id: string) => {
    if (expanded === id) { setExpanded(null); return; }
    setExpanded(id);
    if (!sessionDetail[id]) {
      try {
        const res = await reportsApi.getSession(id);
        setSessionDetail(prev => ({ ...prev, [id]: res.data }));
      } catch {}
    }
  };

  const formatDuration = (sec: number | null) => {
    if (!sec) return '—';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  return (
    <>
      <div className="page-header">
        <h2>{t.reports.title}</h2>
        <p>{t.reports.subtitle}</p>
      </div>

      <div className="page-body">
        {stats && (
          <div className="grid-4 mb-4">
            <div className="card">
              <div className="card-title">{t.reports.totalTracks}</div>
              <div className="stat-value">{stats.totalTracks}</div>
            </div>
            <div className="card">
              <div className="card-title">{t.reports.totalRuns}</div>
              <div className="stat-value">{stats.totalRuns}</div>
            </div>
            <div className="card">
              <div className="card-title">{t.reports.successful}</div>
              <div className="stat-value" style={{ color: 'var(--success)' }}>{stats.successRuns}</div>
            </div>
            <div className="card">
              <div className="card-title">{t.reports.failed}</div>
              <div className="stat-value" style={{ color: stats.failedRuns > 0 ? 'var(--danger)' : 'inherit' }}>
                {stats.failedRuns}
              </div>
            </div>
          </div>
        )}

        <div className="section-header mb-4">
          <span className="section-title">{t.reports.sessionHistory}</span>
          <select
            className="form-input"
            style={{ width: 160, padding: '6px 12px', fontSize: 13 }}
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
          >
            <option value="">{t.reports.allStatuses}</option>
            <option value="0">{t.reports.statusRunning}</option>
            <option value="1">{t.reports.statusCompleted}</option>
            <option value="2">{t.reports.statusFailed}</option>
            <option value="3">{t.reports.statusCancelled}</option>
          </select>
        </div>

        {loading ? (
          <div className="empty-state"><p>{t.common.loading}</p></div>
        ) : sessions.length === 0 ? (
          <div className="card empty-state">
            <p>{t.reports.noSessions}</p>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>{t.reports.started}</th>
                    <th>{t.reports.status}</th>
                    <th>{t.reports.found}</th>
                    <th>{t.reports.downloaded}</th>
                    <th>{t.reports.errors}</th>
                    <th>{t.reports.duration}</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((s: any) => (
                    <>
                      <tr key={s.id} style={{ cursor: 'pointer' }} onClick={() => toggleExpand(s.id)}>
                        <td>
                          <div style={{ fontWeight: 500 }}>{new Date(s.startedAt).toLocaleString(locale)}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'monospace' }}>#{s.id.slice(-8)}</div>
                        </td>
                        <td>
                          <span className={`badge ${STATUS_MAP[s.status]?.cls || 'badge-muted'}`}>
                            {STATUS_MAP[s.status]?.label || s.status}
                          </span>
                        </td>
                        <td>{s.totalFound}</td>
                        <td style={{ color: 'var(--success)', fontWeight: 600 }}>{s.totalDownloaded}</td>
                        <td style={{ color: s.totalFailed > 0 ? 'var(--danger)' : 'inherit' }}>{s.totalFailed}</td>
                        <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{formatDuration(s.duration)}</td>
                        <td>
                          {expanded === s.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </td>
                      </tr>
                      {expanded === s.id && (
                        <tr key={`${s.id}-detail`}>
                          <td colSpan={7} style={{ background: 'var(--bg-secondary)', padding: 0 }}>
                            <div style={{ padding: 20 }}>
                              {s.errorMessage && (
                                <div className="alert alert-error" style={{ marginBottom: 12 }}>
                                  {s.errorMessage}
                                </div>
                              )}

                              {sessionDetail[s.id]?.tracks?.length > 0 ? (
                                <>
                                  <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12, color: 'var(--text-secondary)' }}>
                                    <Music size={13} style={{ display: 'inline', marginRight: 6 }} />
                                    {t.reports.downloadedTracks} ({sessionDetail[s.id].tracks.length})
                                  </div>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                    {sessionDetail[s.id].tracks.slice(0, 20).map((track: any, i: number) => (
                                      <div key={i} style={{
                                        display: 'flex', alignItems: 'center', gap: 12,
                                        padding: '8px 12px', background: 'var(--bg-card)',
                                        borderRadius: 6, fontSize: 12
                                      }}>
                                        <span className={`badge badge-${track.success ? 'success' : 'danger'}`} style={{ fontSize: 10 }}>
                                          {track.success ? '✓' : '✗'}
                                        </span>
                                        <span style={{ flex: 1, fontWeight: 500 }}>{track.fileName}</span>
                                        {track.artist && <span style={{ color: 'var(--text-muted)' }}>{track.artist}</span>}
                                        <span style={{ color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                                          {track.fileSizeBytes ? `${(track.fileSizeBytes / 1024 / 1024).toFixed(1)} MB` : ''}
                                        </span>
                                        <span style={{ color: 'var(--text-muted)' }}>{track.communityName}</span>
                                      </div>
                                    ))}
                                    {sessionDetail[s.id].tracks.length > 20 && (
                                      <div style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', padding: '4px 0' }}>
                                        {t.reports.moreTracksHidden.replace('{n}', String(sessionDetail[s.id].tracks.length - 20))}
                                      </div>
                                    )}
                                  </div>
                                </>
                              ) : (
                                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>{t.reports.noTracksInSession}</p>
                              )}

                              {sessionDetail[s.id]?.logs?.length > 0 && (
                                <div style={{ marginTop: 16 }}>
                                  <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8, color: 'var(--text-secondary)' }}>{t.reports.log}</div>
                                  <div className="log-box" style={{ maxHeight: 160 }}>
                                    {sessionDetail[s.id].logs.map((l: string, i: number) => (
                                      <div key={i} className={`log-entry${l.includes('Error') || l.includes('Failed') ? ' error' : ''}`}>{l}</div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>

            {pagination.pages > 1 && (
              <div className="flex items-center justify-between" style={{ marginTop: 16 }}>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  {pagination.total} {t.reports.sessions}
                </span>
                <div className="flex gap-2">
                  <button
                    className="btn btn-ghost btn-sm"
                    disabled={pagination.page <= 1}
                    onClick={() => load(pagination.page - 1)}
                  >
                    {t.reports.prev}
                  </button>
                  <span style={{ fontSize: 13, padding: '6px 12px', color: 'var(--text-secondary)' }}>
                    {pagination.page} / {pagination.pages}
                  </span>
                  <button
                    className="btn btn-ghost btn-sm"
                    disabled={pagination.page >= pagination.pages}
                    onClick={() => load(pagination.page + 1)}
                  >
                    {t.reports.next}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
