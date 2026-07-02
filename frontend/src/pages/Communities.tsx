import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, ToggleLeft, ToggleRight, X } from 'lucide-react';
import { communitiesApi } from '../api/client';
import { useI18n } from '../i18n';

type Community = {
  id: string;
  name: string;
  username: string;
  isActive: boolean;
  customDownloadPath: string | null;
  lastParsedAt: string | null;
  createdAt: string;
};

const emptyForm = { name: '', username: '', isActive: true, customDownloadPath: '' };

export default function Communities() {
  const { t, lang } = useI18n();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<{ open: boolean; editing: Community | null }>({ open: false, editing: null });
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await communitiesApi.getAll();
      setCommunities(res.data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setForm(emptyForm);
    setModal({ open: true, editing: null });
  };

  const openEdit = (c: Community) => {
    setForm({ name: c.name, username: c.username, isActive: c.isActive, customDownloadPath: c.customDownloadPath || '' });
    setModal({ open: true, editing: c });
  };

  const handleSave = async () => {
    if (!form.name || !form.username) return;
    setSaving(true);
    try {
      const data = { ...form, customDownloadPath: form.customDownloadPath || null };
      if (modal.editing) {
        await communitiesApi.update(modal.editing.id, data);
      } else {
        await communitiesApi.create(data);
      }
      setModal({ open: false, editing: null });
      await load();
    } catch (e: any) {
      alert(e.response?.data?.error || t.communities.saveError);
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    try {
      await communitiesApi.delete(id);
      setDeleteConfirm(null);
      await load();
    } catch {}
  };

  const handleToggle = async (id: string) => {
    try {
      await communitiesApi.toggle(id);
      await load();
    } catch {}
  };

  const locale = lang === 'ru' ? 'ru' : 'en';

  return (
    <>
      <div className="page-header">
        <h2>{t.communities.title}</h2>
        <p>{t.communities.subtitle}</p>
      </div>

      <div className="page-body">
        <div className="section-header">
          <span className="section-title">
            {communities.length} {communities.length === 1 ? t.communities.community : t.communities.communities}
          </span>
          <button className="btn btn-primary btn-sm" onClick={openCreate}>
            <Plus size={14} /> {t.common.add}
          </button>
        </div>

        {loading ? (
          <div className="empty-state"><p>{t.common.loading}</p></div>
        ) : communities.length === 0 ? (
          <div className="card empty-state">
            <p style={{ marginBottom: 12 }}>{t.communities.noCommunities}</p>
            <button className="btn btn-primary btn-sm" onClick={openCreate}>
              <Plus size={14} /> {t.communities.addFirst}
            </button>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>{t.communities.name}</th>
                  <th>Username</th>
                  <th>{t.communities.status}</th>
                  <th>{t.communities.path}</th>
                  <th>{t.communities.lastParsed}</th>
                  <th>{t.communities.actions}</th>
                </tr>
              </thead>
              <tbody>
                {communities.map(c => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 500 }}>{c.name}</td>
                    <td style={{ color: 'var(--accent)', fontFamily: 'monospace', fontSize: 12 }}>@{c.username}</td>
                    <td>
                      <span className={`badge badge-${c.isActive ? 'success' : 'muted'}`}>
                        {c.isActive ? t.common.active : t.common.disabled}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12, fontFamily: 'monospace' }}>
                      {c.customDownloadPath || '—'}
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
                      {c.lastParsedAt ? new Date(c.lastParsedAt).toLocaleString(locale) : t.communities.neverParsed}
                    </td>
                    <td>
                      <div className="actions-row">
                        <button
                          className="btn-icon btn"
                          title={c.isActive ? t.communities.disable : t.communities.enable}
                          onClick={() => handleToggle(c.id)}
                        >
                          {c.isActive ? <ToggleRight size={15} style={{ color: 'var(--success)' }} /> : <ToggleLeft size={15} />}
                        </button>
                        <button className="btn-icon btn" onClick={() => openEdit(c)}>
                          <Pencil size={14} />
                        </button>
                        <button
                          className="btn-icon btn"
                          style={{ color: 'var(--danger)' }}
                          onClick={() => setDeleteConfirm(c.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal.open && (
        <div className="modal-overlay" onClick={() => setModal({ open: false, editing: null })}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{modal.editing ? t.communities.editCommunity : t.communities.addCommunity}</h3>
              <button className="btn-icon btn" onClick={() => setModal({ open: false, editing: null })}>
                <X size={16} />
              </button>
            </div>

            <div className="form-group">
              <label className="form-label">{t.communities.name}</label>
              <input
                type="text"
                className="form-input"
                placeholder={t.communities.namePlaceholder}
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                autoFocus
              />
            </div>

            <div className="form-group">
              <label className="form-label">{t.communities.channelUsername}</label>
              <input
                type="text"
                className="form-input"
                placeholder={t.communities.channelUsernamePlaceholder}
                value={form.username}
                onChange={e => setForm({ ...form, username: e.target.value })}
              />
              <p className="form-hint">{t.communities.channelUsernameHint}</p>
            </div>

            <div className="form-group">
              <label className="form-label">{t.communities.customPath}</label>
              <input
                type="text"
                className="form-input"
                placeholder={t.communities.customPathPlaceholder}
                value={form.customDownloadPath}
                onChange={e => setForm({ ...form, customDownloadPath: e.target.value })}
              />
              <p className="form-hint">{t.communities.customPathHint}</p>
            </div>

            <div className="flex items-center gap-3">
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={e => setForm({ ...form, isActive: e.target.checked })}
                />
                <span className="toggle-slider" />
              </label>
              <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{t.communities.isActive}</span>
            </div>

            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setModal({ open: false, editing: null })}>
                {t.common.cancel}
              </button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.name || !form.username}>
                {saving ? <span className="spinner" /> : null}
                {modal.editing ? t.common.save : t.common.add}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal" style={{ maxWidth: 360 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{t.communities.deleteTitle}</h3>
            </div>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
              {t.communities.deleteWarning}
            </p>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setDeleteConfirm(null)}>{t.common.cancel}</button>
              <button className="btn btn-danger" onClick={() => handleDelete(deleteConfirm)}>{t.common.delete}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
