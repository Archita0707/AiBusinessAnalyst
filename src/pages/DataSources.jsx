import { useEffect, useMemo, useState } from 'react';
import {
  Database,
  Plus,
  Search,
  Table2,
  KeyRound,
  Link2,
  X,
  AlertCircle,
} from 'lucide-react';
import {
  connectDataSource,
  getDataSources,
  getDataSourceSchema,
} from '../Services/api';

export default function DataSources() {
  const [dataSources, setDataSources] = useState([]);
  const [selectedDs, setSelectedDs] = useState(null);
  const [schema, setSchema] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingSchema, setLoadingSchema] = useState(false);
  const [error, setError] = useState('');
  const [searchCol, setSearchCol] = useState('');

  // Admin Connect modal
  const [modalOpen, setModalOpen] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState('');
  const [alias, setAlias] = useState('');
  const [connectionString, setConnectionString] = useState('');

  const isAdmin = useMemo(() => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      return user.role === 'Admin';
    } catch {
      return false;
    }
  }, []);

  const loadSources = async () => {
    setLoadingList(true);
    setError('');
    try {
      const res = await getDataSources();
      const list = Array.isArray(res.data) ? res.data : [];
      setDataSources(list);
      if (list.length > 0 && !selectedDs) {
        setSelectedDs(list[0]);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load data sources.');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    let active = true;
    getDataSources()
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data) ? res.data : [];
        setDataSources(list);
        if (list.length > 0) {
          setSelectedDs(list[0]);
          setLoadingSchema(true);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || 'Failed to load data sources.');
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedDs) return;
    let active = true;
    getDataSourceSchema(selectedDs.id)
      .then((res) => {
        if (active) setSchema(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) setSchema([]);
      })
      .finally(() => {
        if (active) setLoadingSchema(false);
      });
    return () => {
      active = false;
    };
  }, [selectedDs]);

  const groupedTables = useMemo(() => {
    const q = searchCol.toLowerCase();
    const map = {};
    schema.forEach((col) => {
      const matches =
        !q ||
        col.tableName.toLowerCase().includes(q) ||
        col.columnName.toLowerCase().includes(q) ||
        col.dataType.toLowerCase().includes(q);
      if (!matches) return;
      if (!map[col.tableName]) map[col.tableName] = [];
      map[col.tableName].push(col);
    });
    return Object.entries(map);
  }, [schema, searchCol]);

  const handleConnect = async (e) => {
    e.preventDefault();
    setConnectError('');
    setConnecting(true);
    try {
      const res = await connectDataSource(alias.trim(), connectionString.trim());
      setModalOpen(false);
      setAlias('');
      setConnectionString('');
      await loadSources();
      setSelectedDs(res.data);
    } catch (err) {
      setConnectError(
        err.response?.data?.detail ||
          err.response?.data?.message ||
          'Failed to connect to SQL Server.'
      );
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Data Sources & Schema Explorer</h1>
          <p className="page-subtitle">
            Inspect profiled tables, column types, primary keys, and foreign-key relationships.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setConnectError('');
              setModalOpen(true);
            }}
          >
            <Plus size={16} /> Connect Database
          </button>
        )}
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1.25rem' }}>
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      <div className="datasources-grid">
        {/* Left: Data Sources List */}
        <div className="card card-pad">
          <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.85rem' }}>
            Registered Databases ({dataSources.length})
          </h2>

          {loadingList ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>Loading data sources...</p>
          ) : dataSources.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No databases connected yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {dataSources.map((ds) => {
                const active = selectedDs?.id === ds.id;
                return (
                  <button
                    key={ds.id}
                    type="button"
                    onClick={() => {
                      setLoadingSchema(true);
                      setSelectedDs(ds);
                    }}
                    style={{
                      textAlign: 'left',
                      padding: '0.85rem 1rem',
                      borderRadius: 10,
                      cursor: 'pointer',
                      background: active ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                      border: active ? '1px solid var(--accent)' : '1px solid var(--border-subtle)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        <Database size={16} style={{ color: 'var(--accent-text)' }} />
                        {ds.alias}
                      </span>
                      <span className="badge badge-neutral">ID #{ds.id}</span>
                    </div>
                    <div style={{ marginTop: '0.45rem', fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', gap: '0.85rem' }}>
                      <span>{ds.tableCount} tables</span>
                      <span>{ds.columnCount} columns</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Schema Metadata Explorer */}
        <div className="card card-pad">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>
                {selectedDs ? `Schema: ${selectedDs.alias}` : 'Select a Data Source'}
              </h2>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {groupedTables.length} matching tables
              </p>
            </div>

            <div style={{ position: 'relative', minWidth: 240 }}>
              <Search
                size={15}
                style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
              />
              <input
                type="text"
                className="input"
                style={{ paddingLeft: '2.1rem' }}
                placeholder="Filter tables or columns..."
                value={searchCol}
                onChange={(e) => setSearchCol(e.target.value)}
              />
            </div>
          </div>

          {loadingSchema ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>Loading schema metadata...</p>
          ) : groupedTables.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No schema columns match your filter.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {groupedTables.map(([tableName, cols]) => (
                <div key={tableName} className="card" style={{ background: 'var(--bg-subtle)', overflow: 'hidden' }}>
                  <div
                    style={{
                      padding: '0.65rem 1rem',
                      borderBottom: '1px solid var(--border-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, fontSize: '0.9rem', color: 'var(--accent-text)' }}>
                      <Table2 size={15} /> {tableName}
                    </span>
                    <span className="badge badge-neutral">{cols.length} cols</span>
                  </div>

                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Column</th>
                          <th>Data Type</th>
                          <th>Constraints</th>
                        </tr>
                      </thead>
                      <tbody>
                        {cols.map((col) => (
                          <tr key={col.columnName}>
                            <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{col.columnName}</td>
                            <td>
                              <code style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{col.dataType}</code>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                                {col.isPrimaryKey && (
                                  <span className="badge badge-warning">
                                    <KeyRound size={11} /> PK
                                  </span>
                                )}
                                {col.foreignKeyTable && (
                                  <span className="badge badge-accent">
                                    <Link2 size={11} /> FK → {col.foreignKeyTable}.{col.foreignKeyColumn}
                                  </span>
                                )}
                                {!col.isPrimaryKey && !col.foreignKeyTable && (
                                  <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>—</span>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Connect Database Modal (Admin) */}
      {modalOpen && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Connect SQL Server Database</h2>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModalOpen(false)}>
                <X size={15} />
              </button>
            </div>

            {connectError && (
              <div className="alert alert-error" style={{ marginBottom: '0.9rem' }}>
                <AlertCircle size={16} />
                <span>{connectError}</span>
              </div>
            )}

            <form onSubmit={handleConnect} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  Alias Name
                </label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g., AdventureWorksLT2022"
                  required
                  value={alias}
                  onChange={(e) => setAlias(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  SQL Server Connection String
                </label>
                <textarea
                  className="textarea"
                  rows={3}
                  style={{ fontFamily: 'monospace', fontSize: '0.82rem' }}
                  placeholder="Server=localhost\MSSQLSERVER02;Database=AdventureWorksLT2022;Trusted_Connection=True;TrustServerCertificate=True;"
                  required
                  value={connectionString}
                  onChange={(e) => setConnectionString(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={connecting}>
                  {connecting ? 'Profiling Schema...' : 'Connect & Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
