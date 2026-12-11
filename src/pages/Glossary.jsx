import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  BookOpen,
  Plus,
  Pencil,
  Trash2,
  Copy,
  Check,
  X,
  AlertCircle,
} from 'lucide-react';
import {
  createGlossaryTerm,
  deleteGlossaryTerm,
  getDataSources,
  getGlossary,
  updateGlossaryTerm,
} from '../Services/api';

export default function Glossary() {
  const [terms, setTerms] = useState([]);
  const [dataSources, setDataSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDs, setSelectedDs] = useState('All');
  const [copiedId, setCopiedId] = useState(null);

  // Admin modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTerm, setEditingTerm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    termName: '',
    description: '',
    sqlExpression: '',
    dataSourceId: '',
  });

  const isAdmin = useMemo(() => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      return user.role === 'Admin';
    } catch {
      return false;
    }
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [glosRes, dsRes] = await Promise.all([getGlossary(), getDataSources()]);
      const dsList = Array.isArray(dsRes.data) ? dsRes.data : [];
      setTerms(Array.isArray(glosRes.data) ? glosRes.data : []);
      setDataSources(dsList);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load business glossary terms.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([getGlossary(), getDataSources()])
      .then(([glosRes, dsRes]) => {
        if (!active) return;
        setTerms(Array.isArray(glosRes.data) ? glosRes.data : []);
        setDataSources(Array.isArray(dsRes.data) ? dsRes.data : []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || 'Failed to load business glossary terms.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const dsAliasMap = useMemo(() => {
    const map = {};
    dataSources.forEach((d) => {
      map[d.id] = d.alias;
    });
    return map;
  }, [dataSources]);

  const filteredTerms = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return terms.filter((item) => {
      const matchesText =
        (item.termName || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q) ||
        (item.sqlExpression || '').toLowerCase().includes(q);
      const matchesDs =
        selectedDs === 'All' || String(item.dataSourceId) === selectedDs;
      return matchesText && matchesDs;
    });
  }, [terms, searchTerm, selectedDs]);

  const openCreateModal = () => {
    setEditingTerm(null);
    setFormError('');
    setForm({
      termName: '',
      description: '',
      sqlExpression: '',
      dataSourceId: dataSources[0] ? String(dataSources[0].id) : '',
    });
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingTerm(item);
    setFormError('');
    setForm({
      termName: item.termName || '',
      description: item.description || '',
      sqlExpression: item.sqlExpression || '',
      dataSourceId: String(item.dataSourceId || ''),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);

    const payload = {
      termName: form.termName.trim(),
      description: form.description.trim(),
      sqlExpression: form.sqlExpression.trim(),
      dataSourceId: Number(form.dataSourceId),
    };

    try {
      if (editingTerm) {
        await updateGlossaryTerm(editingTerm.id, payload);
      } else {
        await createGlossaryTerm(payload);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save glossary term.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete glossary term "${item.termName}"?`)) return;
    try {
      await deleteGlossaryTerm(item.id);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete term.');
    }
  };

  const handleCopy = (id, expr) => {
    navigator.clipboard.writeText(expr || '');
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Business Glossary</h1>
          <p className="page-subtitle">
            Semantic mappings translating company terminology into verified SQL expressions.
          </p>
        </div>

        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={16} /> Add Glossary Term
          </button>
        )}
      </div>

      {/* Filters */}
      <div
        className="card card-pad"
        style={{
          marginBottom: '1.25rem',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.85rem',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: 420 }}>
          <Search
            size={16}
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            className="input"
            style={{ paddingLeft: '2.35rem' }}
            placeholder="Search term name, description, or SQL expression..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>Data Source:</span>
          <select
            className="select"
            style={{ width: 'auto', minWidth: 180 }}
            value={selectedDs}
            onChange={(e) => setSelectedDs(e.target.value)}
          >
            <option value="All">All Data Sources</option>
            {dataSources.map((ds) => (
              <option key={ds.id} value={String(ds.id)}>
                {ds.alias}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1.25rem' }}>
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}

      {/* Table */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Term Name</th>
                <th>Description</th>
                <th>SQL Expression</th>
                <th>Data Source</th>
                {isAdmin && <th style={{ textAlign: 'right' }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={isAdmin ? 5 : 4} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    Loading business glossary...
                  </td>
                </tr>
              ) : filteredTerms.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 5 : 4} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    No glossary terms match your filters.
                  </td>
                </tr>
              ) : (
                filteredTerms.map((item) => (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 600, color: 'var(--accent-text)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <BookOpen size={15} />
                        <span>{item.termName}</span>
                      </div>
                    </td>
                    <td style={{ maxWidth: 380 }}>{item.description}</td>
                    <td>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                        <code
                          style={{
                            padding: '0.25rem 0.55rem',
                            borderRadius: 6,
                            background: 'var(--bg-code)',
                            color: 'var(--text-code)',
                            fontSize: '0.78rem',
                          }}
                        >
                          {item.sqlExpression}
                        </code>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '0.25rem 0.4rem' }}
                          onClick={() => handleCopy(item.id, item.sqlExpression)}
                          aria-label={`Copy SQL for ${item.termName}`}
                        >
                          {copiedId === item.id ? <Check size={12} /> : <Copy size={12} />}
                        </button>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-neutral">
                        {dsAliasMap[item.dataSourceId] || `DS #${item.dataSourceId}`}
                      </span>
                    </td>
                    {isAdmin && (
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ marginRight: '0.4rem' }}
                          onClick={() => openEditModal(item)}
                        >
                          <Pencil size={13} /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-ghost btn-sm"
                          onClick={() => handleDelete(item)}
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal (Admin) */}
      {modalOpen && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                {editingTerm ? 'Edit Glossary Term' : 'Add Glossary Term'}
              </h2>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModalOpen(false)}>
                <X size={15} />
              </button>
            </div>

            {formError && (
              <div className="alert alert-error" style={{ marginBottom: '0.9rem' }}>
                <AlertCircle size={16} />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  Term Name
                </label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g., High Value Product"
                  required
                  value={form.termName}
                  onChange={(e) => setForm({ ...form, termName: e.target.value })}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  Business Description
                </label>
                <textarea
                  className="textarea"
                  rows={2}
                  placeholder="Plain-English meaning for the AI prompt..."
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  SQL Expression / Rule
                </label>
                <input
                  type="text"
                  className="input"
                  style={{ fontFamily: 'monospace' }}
                  placeholder="e.g., ListPrice > 1000"
                  required
                  value={form.sqlExpression}
                  onChange={(e) => setForm({ ...form, sqlExpression: e.target.value })}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  Data Source
                </label>
                <select
                  className="select"
                  required
                  value={form.dataSourceId}
                  onChange={(e) => setForm({ ...form, dataSourceId: e.target.value })}
                >
                  <option value="">Select Data Source...</option>
                  {dataSources.map((ds) => (
                    <option key={ds.id} value={ds.id}>
                      {ds.alias}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingTerm ? 'Save Changes' : 'Create Term'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
