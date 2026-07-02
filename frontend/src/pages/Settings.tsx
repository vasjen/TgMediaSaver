import { useEffect, useState } from 'react';
import { Save, Phone, KeyRound, FolderOpen, CheckCircle, AlertCircle, X, Globe, Lock, Sun, Moon } from 'lucide-react';
import { settingsApi, ProxyType } from '../api/client';
import { useI18n, Lang, Theme } from '../i18n';

type Step = 'settings' | 'phone' | 'code';

interface ProxySettings {
  isProxyEnabled: boolean;
  proxyType: Exclude<ProxyType, 'None'>;
  proxyHost: string;
  proxyPort: string;
  proxyUsername: string;
  proxyPassword: string;
  mtProtoSecret: string;
}

const DEFAULT_PROXY: ProxySettings = {
  isProxyEnabled: false,
  proxyType: 'Http',
  proxyHost: '',
  proxyPort: '',
  proxyUsername: '',
  proxyPassword: '',
  mtProtoSecret: '',
};

export default function Settings() {
  const { t, lang, setLang, theme, setTheme } = useI18n();
  const [form, setForm] = useState({ apiId: '', apiHash: '', phoneNumber: '', downloadPath: '/music' });
  const [proxy, setProxy] = useState<ProxySettings>(DEFAULT_PROXY);
  const [proxyPasswordSet, setProxyPasswordSet] = useState(false);
  const [tgStatus, setTgStatus] = useState<{ isAuthorized: boolean } | null>(null);
  const [step, setStep] = useState<Step>('settings');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [testLoading, setTestLoading] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [showClearModal, setShowClearModal] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [settingsRes, statusRes] = await Promise.all([
          settingsApi.get(),
          settingsApi.getStatus(),
        ]);
        const s = settingsRes.data;
        if (s.configured) {
          setForm({
            apiId: s.apiId?.toString() || '',
            apiHash: '',
            phoneNumber: s.phoneNumber || '',
            downloadPath: s.downloadPath || '/music',
          });
          setProxy({
            isProxyEnabled: s.isProxyEnabled || false,
            proxyType: (s.proxyType === 'None' ? 'Http' : s.proxyType) as Exclude<ProxyType, 'None'>,
            proxyHost: s.proxyHost || '',
            proxyPort: s.proxyPort?.toString() || '',
            proxyUsername: s.proxyUsername || '',
            proxyPassword: '',
            mtProtoSecret: s.mtProtoSecret || '',
          });
          setProxyPasswordSet(s.proxyPasswordSet || false);
        }
        setTgStatus(statusRes.data);
      } catch {}
    };
    load();
  }, []);

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const handleSave = async () => {
    if (!form.apiId) { showMessage('error', t.settings.apiIdRequired); return; }
    if (proxy.isProxyEnabled && (!proxy.proxyHost || !proxy.proxyPort)) {
      showMessage('error', t.settings.proxyHostRequired); return;
    }
    setLoading(true);
    try {
      await settingsApi.update({
        apiId: parseInt(form.apiId),
        apiHash: form.apiHash,
        phoneNumber: form.phoneNumber,
        downloadPath: form.downloadPath,
        isProxyEnabled: proxy.isProxyEnabled,
        proxyType: proxy.isProxyEnabled ? proxy.proxyType : 'None',
        proxyHost: proxy.isProxyEnabled ? (proxy.proxyHost || null) : null,
        proxyPort: proxy.isProxyEnabled && proxy.proxyPort ? parseInt(proxy.proxyPort) : null,
        proxyUsername: proxy.isProxyEnabled ? (proxy.proxyUsername || null) : null,
        proxyPassword: proxy.isProxyEnabled ? (proxy.proxyPassword || null) : null,
        mtProtoSecret: proxy.isProxyEnabled ? (proxy.mtProtoSecret || null) : null,
      });
      showMessage('success', t.settings.settingsSaved);
      setTgStatus({ isAuthorized: false });
    } catch (e: any) {
      showMessage('error', e.response?.data?.error || t.common.error);
    }
    setLoading(false);
  };

  const handleSendCode = async () => {
    if (!form.phoneNumber) { showMessage('error', 'Enter phone number'); return; }
    setLoading(true);
    try {
      await settingsApi.authorize(form.phoneNumber);
      setStep('code');
      showMessage('success', 'Code sent to Telegram');
    } catch (e: any) {
      showMessage('error', e.response?.data?.error || t.common.error);
    }
    setLoading(false);
  };

  const handleConfirmCode = async () => {
    if (!code) { showMessage('error', 'Enter the code'); return; }
    setLoading(true);
    try {
      const res = await settingsApi.confirmAuth(code, password || undefined);
      if (res.data.success) {
        showMessage('success', 'Authorization successful!');
        setTgStatus({ isAuthorized: true });
        setStep('settings');
        setCode(''); setPassword('');
      } else {
        showMessage('error', 'Invalid code');
      }
    } catch (e: any) {
      showMessage('error', e.response?.data?.error || t.common.error);
    }
    setLoading(false);
  };

  const handleClearAuth = async () => {
    setShowClearModal(false);
    setLoading(true);
    try {
      await settingsApi.clearAuth();
      setTgStatus({ isAuthorized: false });
      setStep('settings');
      showMessage('success', t.settings.authCleared);
    } catch (e: any) {
      showMessage('error', e.response?.data?.error || t.common.error);
    }
    setLoading(false);
  };

  const handleTestConnection = async () => {
    setTestLoading(true);
    setTestResult(null);
    try {
      const res = await settingsApi.testConnection();
      setTestResult({ success: res.data.success, message: res.data.message });
    } catch {
      setTestResult({ success: false, message: t.common.error });
    }
    setTestLoading(false);
  };

  const setP = (key: keyof ProxySettings, val: string) =>
    setProxy(prev => ({ ...prev, [key]: val }));

  const needsAuth = proxy.isProxyEnabled && (proxy.proxyType === 'Http' || proxy.proxyType === 'Socks5');
  const needsSecret = proxy.isProxyEnabled && proxy.proxyType === 'MtProto';

  const segmentBtn = (active: boolean, onClick: () => void, children: React.ReactNode) => (
    <button
      onClick={onClick}
      style={{
        padding: '8px 18px', borderRadius: 8, border: '1px solid',
        borderColor: active ? 'var(--accent)' : 'var(--border)',
        background: active ? 'var(--accent)' : 'var(--surface-2)',
        color: active ? '#fff' : 'var(--text-secondary)',
        cursor: 'pointer', fontSize: 13, fontWeight: active ? 700 : 400,
        transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: 6,
      }}
    >{children}</button>
  );

  return (
    <>
      <div className="page-header">
        <h2>{t.settings.title}</h2>
        <p>{t.settings.subtitle}</p>
      </div>

      <div className="page-body">
        {message && (
          <div className={`alert alert-${message.type}`}>
            {message.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
            {message.text}
            <button onClick={() => setMessage(null)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}>
              <X size={14} />
            </button>
          </div>
        )}

        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-title"><Globe size={14} /> {t.settings.appearance}</div>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>{t.settings.appearanceSubtitle}</p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10, color: 'var(--text-muted)' }}>
                {t.settings.languageTitle}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {segmentBtn(lang === 'en', () => setLang('en' as Lang), 'English')}
                {segmentBtn(lang === 'ru', () => setLang('ru' as Lang), 'Русский')}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10, color: 'var(--text-muted)' }}>
                {t.settings.themeTitle}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {segmentBtn(theme === 'dark', () => setTheme('dark' as Theme), <><Moon size={14} /> {t.settings.themeDark}</>)}
                {segmentBtn(theme === 'light', () => setTheme('light' as Theme), <><Sun size={14} /> {t.settings.themeLight}</>)}
              </div>
            </div>
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: 24 }}>
          <div className="card">
            <div className="card-title"><KeyRound size={14} /> {t.settings.telegram}</div>

            <div className="form-group">
              <label className="form-label">{t.settings.apiId}</label>
              <input type="number" className="form-input" placeholder="12345678"
                value={form.apiId} onChange={e => setForm({ ...form, apiId: e.target.value })} />
              <p className="form-hint">{t.settings.apiIdHint}</p>
            </div>

            <div className="form-group">
              <label className="form-label">{t.settings.apiHash}</label>
              <input type="password" className="form-input" placeholder="••••••••••••••••"
                value={form.apiHash} onChange={e => setForm({ ...form, apiHash: e.target.value })} />
            </div>

            <div className="form-group">
              <label className="form-label">{t.settings.phoneNumber}</label>
              <input type="text" className="form-input" placeholder="+79991234567"
                value={form.phoneNumber} onChange={e => setForm({ ...form, phoneNumber: e.target.value })} />
            </div>

            <div className="form-group">
              <label className="form-label"><FolderOpen size={13} /> {t.settings.downloadPath}</label>
              <input type="text" className="form-input" placeholder="/music"
                value={form.downloadPath} onChange={e => setForm({ ...form, downloadPath: e.target.value })} />
              <p className="form-hint">{t.settings.downloadPathHint}</p>
            </div>
          </div>

          <div className="card">
            <div className="card-title"><Phone size={14} /> {t.settings.authorization}</div>

            <div className={`alert ${tgStatus?.isAuthorized ? 'alert-success' : 'alert-warning'}`} style={{ marginBottom: 20 }}>
              {tgStatus?.isAuthorized
                ? <><CheckCircle size={16} /> {t.settings.authorized}</>
                : <><AlertCircle size={16} /> {t.settings.notAuthorized}</>}
            </div>

            {step === 'settings' && !tgStatus?.isAuthorized && (
              <>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>{t.settings.authHint}</p>
                <button className="btn btn-ghost w-full" onClick={() => setStep('phone')} disabled={!form.phoneNumber}>
                  <Phone size={15} /> {t.settings.getCode}
                </button>
              </>
            )}

            {step === 'phone' && (
              <>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
                  {t.settings.sendingTo} <strong>{form.phoneNumber}</strong>
                </p>
                <div className="flex gap-2">
                  <button className="btn btn-ghost" onClick={() => setStep('settings')}>{t.common.back}</button>
                  <button className="btn btn-primary" onClick={handleSendCode} disabled={loading}>
                    {loading ? <span className="spinner" /> : null}
                    {t.settings.sendCode}
                  </button>
                </div>
              </>
            )}

            {step === 'code' && (
              <>
                <div className="form-group">
                  <label className="form-label">{t.settings.codeFromTelegram}</label>
                  <input type="text" className="form-input" placeholder="12345" maxLength={6}
                    value={code} onChange={e => setCode(e.target.value)} autoFocus />
                </div>
                <div className="form-group">
                  <label className="form-label">{t.settings.password2fa}</label>
                  <input type="password" className="form-input" placeholder={t.settings.password2faHint}
                    value={password} onChange={e => setPassword(e.target.value)} />
                </div>
                <div className="flex gap-2">
                  <button className="btn btn-ghost" onClick={() => setStep('settings')}>{t.common.cancel}</button>
                  <button className="btn btn-primary" onClick={handleConfirmCode} disabled={loading}>
                    {loading ? <span className="spinner" /> : null}
                    {t.settings.confirmCode}
                  </button>
                </div>
              </>
            )}

            {tgStatus?.isAuthorized && (
              <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button className="btn btn-ghost w-full"
                  onClick={() => { setTgStatus({ isAuthorized: false }); setStep('phone'); }}>
                  {t.settings.reauthorize}
                </button>
                <button className="btn btn-danger w-full" onClick={() => setShowClearModal(true)} disabled={loading} style={{ opacity: 0.85 }}>
                  {t.settings.clearAuth}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: proxy.isProxyEnabled ? 20 : 0 }}>
            <div>
              <div className="card-title" style={{ marginBottom: 2 }}><Globe size={14} /> {t.settings.proxyTitle}</div>
              {!proxy.isProxyEnabled && (
                <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                  {t.settings.proxyDisabledHint}
                </p>
              )}
            </div>
            <label className="toggle" style={{ flexShrink: 0, marginLeft: 16 }}>
              <input
                type="checkbox"
                checked={proxy.isProxyEnabled}
                onChange={e => setProxy(prev => ({ ...prev, isProxyEnabled: e.target.checked }))}
              />
              <span className="toggle-slider" />
            </label>
          </div>

          {proxy.isProxyEnabled && (
            <>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>{t.settings.proxyHint}</p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 20 }}>
                {(['Http', 'Socks5', 'MtProto'] as Exclude<ProxyType, 'None'>[]).map(type => (
                  <button key={type} onClick={() => setP('proxyType', type)}
                    style={{
                      padding: '10px 8px', borderRadius: 8, border: '1px solid',
                      borderColor: proxy.proxyType === type ? 'var(--accent)' : 'var(--border)',
                      background: proxy.proxyType === type ? 'var(--accent)' : 'var(--surface-2)',
                      color: proxy.proxyType === type ? '#fff' : 'var(--text-secondary)',
                      cursor: 'pointer', fontSize: 13, fontWeight: proxy.proxyType === type ? 700 : 400,
                      transition: 'all 0.15s', textAlign: 'center',
                    }}
                  >
                    {type}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">{t.settings.proxyHost}</label>
                    <input type="text" className="form-input" placeholder="proxy.example.com"
                      value={proxy.proxyHost} onChange={e => setP('proxyHost', e.target.value)} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">{t.settings.proxyPort}</label>
                    <input type="number" className="form-input"
                      placeholder={proxy.proxyType === 'Http' ? '3128' : proxy.proxyType === 'Socks5' ? '1080' : '443'}
                      value={proxy.proxyPort} onChange={e => setP('proxyPort', e.target.value)} />
                  </div>
                </div>

                {needsAuth && (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                      <Lock size={13} style={{ color: 'var(--text-muted)' }} />
                      <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{t.settings.authOptional}</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">{t.settings.proxyLogin}</label>
                        <input type="text" className="form-input" placeholder="username"
                          value={proxy.proxyUsername} onChange={e => setP('proxyUsername', e.target.value)} />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">
                          {t.settings.proxyPassword}{' '}
                          {proxyPasswordSet && !proxy.proxyPassword && (
                            <span style={{ fontSize: 11, color: 'var(--success)', fontWeight: 400 }}>{t.settings.proxyPasswordSaved}</span>
                          )}
                        </label>
                        <input type="password" className="form-input"
                          placeholder={proxyPasswordSet ? `••• ${t.settings.proxyPasswordHint}` : 'password'}
                          value={proxy.proxyPassword} onChange={e => setP('proxyPassword', e.target.value)} />
                      </div>
                    </div>
                  </div>
                )}

                {needsSecret && (
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">{t.settings.mtProtoSecret}</label>
                    <input type="text" className="form-input" placeholder="dd...hex or base64"
                      value={proxy.mtProtoSecret} onChange={e => setP('mtProtoSecret', e.target.value)} />
                    <p className="form-hint">{t.settings.mtProtoSecretHint}</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>


        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 4 }}>
          {testResult && (
            <div className={`alert alert-${testResult.success ? 'success' : 'error'}`}>
              {testResult.success ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
              <span style={{ fontSize: 13 }}>{testResult.success ? t.settings.testConnectionOk + ': ' : t.settings.testConnectionFail + ': '}{testResult.message}</span>
              <button onClick={() => setTestResult(null)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}>
                <X size={14} />
              </button>
            </div>
          )}

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <button className="btn btn-ghost" onClick={handleTestConnection} disabled={testLoading}>
              {testLoading ? <span className="spinner" /> : null}
              {testLoading ? t.settings.testConnectionChecking : t.settings.testConnection}
            </button>
            <button className="btn btn-primary" onClick={handleSave} disabled={loading} style={{ minWidth: 180 }}>
              {loading ? <span className="spinner" /> : <Save size={15} />}
              {t.settings.saveSettings}
            </button>
          </div>
        </div>
      </div>

      {showClearModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
        }}>
          <div className="card" style={{ maxWidth: 420, width: '90%', padding: 28 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(239,68,68,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <AlertCircle size={20} style={{ color: '#ef4444' }} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{t.settings.clearAuth}</div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>{t.settings.clearAuthConfirm}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn btn-ghost" onClick={() => setShowClearModal(false)}>{t.common.cancel}</button>
              <button className="btn btn-danger" onClick={handleClearAuth} disabled={loading}>
                {loading ? <span className="spinner" /> : null}
                {t.settings.clearAuth}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

