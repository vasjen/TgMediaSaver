import { useEffect, useRef, useState } from 'react';
import { Play, Square, RefreshCw, Download, AlertCircle, Settings2, ChevronDown, ChevronUp, Filter } from 'lucide-react';
import { parserApi, ParseOptions, MediaFilterMode } from '../api/client';
import { useParserStatus } from '../components/Layout';
import { useI18n } from '../i18n';

const AUDIO_FORMATS = [
  { ext: 'mp3', label: 'MP3' },
  { ext: 'flac', label: 'FLAC' },
  { ext: 'ogg', label: 'OGG' },
  { ext: 'm4a', label: 'M4A' },
  { ext: 'wav', label: 'WAV' },
  { ext: 'aac', label: 'AAC' },
  { ext: 'opus', label: 'OPUS' },
  { ext: 'wma', label: 'WMA' },
  { ext: 'aiff', label: 'AIFF' },
];

const DEFAULT_OPTIONS: ParseOptions = {
  forceRedownload: false,
  includeHistorical: false,
  dateFrom: null,
  dateTo: null,
  maxTracksPerSession: 0,
  delayBetweenDownloadsMs: 500,
  mediaFilter: 'All',
  includeExtensions: [],
  excludeExtensions: [],
};

const STORAGE_KEY = 'parser_options';

function loadOptions(): ParseOptions {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULT_OPTIONS, ...JSON.parse(raw) };
  } catch {}
  return DEFAULT_OPTIONS;
}

function saveOptions(opts: ParseOptions) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(opts));
  } catch {}
}

export default function Parser() {
  const { t } = useI18n();
  const parserStatus = useParserStatus();
  const [localSessionId, setLocalSessionId] = useState<string | null>(null);
  const [sessionLogs, setSessionLogs] = useState<{
    status: string;
    logs: string[];
    totalFound: number;
    totalDownloaded: number;
    totalFailed: number;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showOptions, setShowOptions] = useState(false);
  const [options, setOptions] = useState<ParseOptions>(loadOptions);
  const logBoxRef = useRef<HTMLDivElement>(null);

  const activeSessionId = localSessionId || parserStatus.currentSessionId;

  useEffect(() => {
    if (!activeSessionId) return;
    const fetchLogs = async () => {
      try {
        const res = await parserApi.getSessionLogs(activeSessionId);
        setSessionLogs(res.data);
        setTimeout(() => {
          if (logBoxRef.current) logBoxRef.current.scrollTop = logBoxRef.current.scrollHeight;
        }, 50);
      } catch {}
    };
    fetchLogs();
    const timer = setInterval(fetchLogs, 2000);
    return () => clearInterval(timer);
  }, [activeSessionId]);

  const handleStart = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await parserApi.start(options);
      setSessionLogs(null);
      if (res.data?.sessionId) setLocalSessionId(res.data.sessionId);
    } catch (e: any) {
      setError(e.response?.data?.error || t.parser.startError);
    }
    setLoading(false);
  };

  const handleStop = async () => {
    setLoading(true);
    try {
      await parserApi.stop();
      setLocalSessionId(null);
    } catch (e: any) {
      setError(e.response?.data?.error || t.parser.stopError);
    }
    setLoading(false);
  };

  const setOpt = <K extends keyof ParseOptions>(key: K, val: ParseOptions[K]) => {
    setOptions(prev => {
      const next = { ...prev, [key]: val };
      saveOptions(next);
      return next;
    });
  };

  const toggleFormat = (ext: string, list: 'includeExtensions' | 'excludeExtensions') => {
    setOptions(prev => {
      const current = prev[list] ?? [];
      const next = current.includes(ext) ? current.filter(e => e !== ext) : [...current, ext];
      const updated = { ...prev, [list]: next };
      saveOptions(updated);
      return updated;
    });
  };

  const hasNonDefault =
    options.forceRedownload || options.includeHistorical || options.dateFrom || options.dateTo ||
    (options.maxTracksPerSession ?? 0) > 0 || (options.delayBetweenDownloadsMs ?? 500) !== 500 ||
    options.mediaFilter !== 'All';

  const downloadPercent = sessionLogs && sessionLogs.totalFound > 0
    ? Math.round((sessionLogs.totalDownloaded / sessionLogs.totalFound) * 100)
    : 0;

  const activeFormatList = options.mediaFilter === 'Include'
    ? options.includeExtensions ?? []
    : options.mediaFilter === 'Exclude'
    ? options.excludeExtensions ?? []
    : [];

  const activeFormatKey: 'includeExtensions' | 'excludeExtensions' =
    options.mediaFilter === 'Include' ? 'includeExtensions' : 'excludeExtensions';

  const FILTER_MODES: { mode: MediaFilterMode; label: string }[] = [
    { mode: 'All', label: t.parser.allFormats },
    { mode: 'Include', label: t.parser.includeOnly },
    { mode: 'Exclude', label: t.parser.excludeSelected },
  ];

  return (
    <>
      <div className="page-header">
        <h2>{t.parser.title}</h2>
        <p>{t.parser.subtitle}</p>
      </div>

      <div className="page-body">
        {error && (
          <div className="alert alert-error">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        <div className="grid-2 mb-4">
          <div className="card">
            <div className="card-title">{t.parser.control}</div>
            <div className="flex items-center gap-3 mb-4">
              <div className={`status-badge ${parserStatus.isRunning ? 'running' : 'idle'}`} style={{ padding: '10px 16px' }}>
                <span className="status-dot" />
                {parserStatus.isRunning ? t.parser.running : t.parser.stopped}
              </div>
            </div>

            <div className="flex gap-2">
              {!parserStatus.isRunning ? (
                <button className="btn btn-success" onClick={handleStart} disabled={loading}>
                  {loading ? <span className="spinner" /> : <Play size={15} />}
                  {t.parser.startParsing}
                </button>
              ) : (
                <button className="btn btn-danger" onClick={handleStop} disabled={loading}>
                  {loading ? <span className="spinner" /> : <Square size={15} />}
                  {t.parser.stop}
                </button>
              )}
              {activeSessionId && (
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => parserApi.getSessionLogs(activeSessionId!).then(r => setSessionLogs(r.data))}
                >
                  <RefreshCw size={13} /> {t.common.refresh}
                </button>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-title">{t.parser.currentSession}</div>
            {sessionLogs ? (
              <>
                <div className="grid-3" style={{ marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: 24, fontWeight: 700 }}>{sessionLogs.totalFound}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t.parser.found}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--success)' }}>{sessionLogs.totalDownloaded}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t.parser.downloaded}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 24, fontWeight: 700, color: sessionLogs.totalFailed > 0 ? 'var(--danger)' : 'inherit' }}>
                      {sessionLogs.totalFailed}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t.parser.errorsCount}</div>
                  </div>
                </div>
                <div className="progress-bar-wrap">
                  <div className="progress-bar-fill" style={{ width: `${downloadPercent}%` }} />
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, textAlign: 'right' }}>
                  {downloadPercent}%
                </div>
              </>
            ) : (
              <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                {parserStatus.isRunning ? t.parser.waitingData : t.parser.noActiveSession}
              </p>
            )}
          </div>
        </div>

        <div className="card mb-4">
          <button
            className="section-header"
            onClick={() => setShowOptions(v => !v)}
            style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
          >
            <span className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Settings2 size={14} />
              {t.parser.options}
              {hasNonDefault && (
                <span style={{
                  background: 'var(--accent)', color: '#000', fontSize: 10,
                  fontWeight: 700, padding: '2px 7px', borderRadius: 99, letterSpacing: '0.05em',
                }}>{t.parser.changed}</span>
              )}
            </span>
            <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>
              {showOptions ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </span>
          </button>

          {showOptions && (
            <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <label className="toggle-row">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{t.parser.includeHistory}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{t.parser.includeHistoryHint}</div>
                  </div>
                  <input type="checkbox" className="toggle"
                    checked={options.includeHistorical ?? false}
                    onChange={e => setOpt('includeHistorical', e.target.checked)} />
                </label>

                <label className="toggle-row">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{t.parser.forceRedownload}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{t.parser.forceRedownloadHint}</div>
                  </div>
                  <input type="checkbox" className="toggle"
                    checked={options.forceRedownload ?? false}
                    onChange={e => setOpt('forceRedownload', e.target.checked)} />
                </label>
              </div>

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <Filter size={14} style={{ color: 'var(--accent)' }} />
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{t.parser.formatFilter}</div>
                </div>
                <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                  {FILTER_MODES.map(({ mode, label }) => (
                    <button key={mode}
                      onClick={() => { setOpt('mediaFilter', mode); setOpt('includeExtensions', []); setOpt('excludeExtensions', []); }}
                      style={{
                        padding: '6px 14px', borderRadius: 8, border: '1px solid',
                        borderColor: options.mediaFilter === mode ? 'var(--accent)' : 'var(--border)',
                        background: options.mediaFilter === mode ? 'var(--accent)' : 'transparent',
                        color: options.mediaFilter === mode ? '#000' : 'var(--text-secondary)',
                        cursor: 'pointer', fontSize: 13, fontWeight: options.mediaFilter === mode ? 700 : 400, transition: 'all 0.15s',
                      }}
                    >{label}</button>
                  ))}
                </div>

                {options.mediaFilter !== 'All' && (
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>
                      {options.mediaFilter === 'Include' ? t.parser.downloadFormats : t.parser.excludeFormats}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {AUDIO_FORMATS.map(({ ext, label }) => {
                        const selected = activeFormatList.includes(ext);
                        return (
                          <button key={ext} onClick={() => toggleFormat(ext, activeFormatKey)}
                            style={{
                              padding: '5px 12px', borderRadius: 6, border: '1px solid', cursor: 'pointer',
                              borderColor: selected ? (options.mediaFilter === 'Include' ? 'var(--success)' : 'var(--danger)') : 'var(--border)',
                              background: selected ? (options.mediaFilter === 'Include' ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)') : 'var(--surface-2)',
                              color: selected ? (options.mediaFilter === 'Include' ? 'var(--success)' : 'var(--danger)') : 'var(--text-muted)',
                              fontSize: 12, fontWeight: selected ? 700 : 400, fontFamily: 'monospace', transition: 'all 0.15s',
                            }}
                          >
                            {selected ? '✓ ' : ''}.{label}
                          </button>
                        );
                      })}
                    </div>
                    {activeFormatList.length === 0 && (
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8, fontStyle: 'italic' }}>
                        {t.parser.selectAtLeastOne}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{t.parser.dateRange}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>{t.parser.dateRangeHint}</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">{t.parser.dateFrom}</label>
                    <input type="date" className="form-input"
                      value={options.dateFrom ?? ''}
                      onChange={e => setOpt('dateFrom', e.target.value || null)} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">{t.parser.dateTo}</label>
                    <input type="date" className="form-input"
                      value={options.dateTo ?? ''}
                      onChange={e => setOpt('dateTo', e.target.value || null)} />
                  </div>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">
                    {t.parser.trackLimit}
                    <span style={{ color: 'var(--text-muted)', fontWeight: 400, marginLeft: 6 }}>{t.parser.trackLimitHint}</span>
                  </label>
                  <input type="number" className="form-input" min={0}
                    value={options.maxTracksPerSession ?? 0}
                    onChange={e => setOpt('maxTracksPerSession', parseInt(e.target.value) || 0)} />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">
                    {t.parser.delay}
                    <span style={{ color: 'var(--text-muted)', fontWeight: 400, marginLeft: 6 }}>
                      {options.delayBetweenDownloadsMs ?? 500} ms
                    </span>
                  </label>
                  <input type="range" min={0} max={3000} step={100}
                    value={options.delayBetweenDownloadsMs ?? 500}
                    onChange={e => setOpt('delayBetweenDownloadsMs', parseInt(e.target.value))}
                    style={{ width: '100%', marginTop: 8, accentColor: 'var(--accent)' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                    <span>0 ms</span><span>1500 ms</span><span>3000 ms</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button className="btn btn-ghost btn-sm" onClick={() => { setOptions(DEFAULT_OPTIONS); saveOptions(DEFAULT_OPTIONS); }}>
                  {t.common.reset}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <div className="section-header">
            <span className="section-title">
              <Download size={14} style={{ display: 'inline', marginRight: 6 }} />
              {t.parser.sessionLog}
            </span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {parserStatus.isRunning ? t.parser.autoRefresh : ''}
            </span>
          </div>

          <div className="log-box" ref={logBoxRef}>
            {sessionLogs && sessionLogs.logs.length > 0 ? (
              sessionLogs.logs.map((log, i) => (
                <div key={i} className={`log-entry${log.includes('Error') || log.includes('Failed') || log.includes('✗') ? ' error' : ''}`}>
                  {log}
                </div>
              ))
            ) : (
              <span style={{ color: 'var(--text-muted)' }}>
                {parserStatus.isRunning ? t.parser.waitingLogs : t.parser.startToSeeLogs}
              </span>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
