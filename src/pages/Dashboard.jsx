import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  CheckCircle2,
  Database,
  MessageSquare,
  RefreshCw,
  ArrowUpRight,
  AlertCircle,
  Play,
} from 'lucide-react';
import { getDataSources, getGlossary, getHistory } from '../Services/api';

export default function Dashboard() {
  const navigate = useNavigate();

  const [history, setHistory] = useState([]);
  const [glossaryCount, setGlossaryCount] = useState(0);
  const [dataSourceCount, setDataSourceCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const fetchDashboardData = async () => {
    const [histRes, glosRes, dsRes] = await Promise.all([
      getHistory(),
      getGlossary(),
      getDataSources(),
    ]);
    return {
      history: Array.isArray(histRes.data) ? histRes.data : [],
      glossaryCount: Array.isArray(glosRes.data) ? glosRes.data.length : 0,
      dataSourceCount: Array.isArray(dsRes.data) ? dsRes.data.length : 0,
    };
  };

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchDashboardData();
      setHistory(data.history);
      setGlossaryCount(data.glossaryCount);
      setDataSourceCount(data.dataSourceCount);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load dashboard metrics from API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchDashboardData()
      .then((data) => {
        if (!active) return;
        setHistory(data.history);
        setGlossaryCount(data.glossaryCount);
        setDataSourceCount(data.dataSourceCount);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || 'Unable to load dashboard metrics from API.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = history.length;
    const succeeded = history.filter((q) => q.executionStatus === 'Success').length;
    const rate = total > 0 ? Math.round((succeeded / total) * 100) : 0;
    return { total, succeeded, rate };
  }, [history]);

  const filteredHistory = useMemo(() => {
    if (statusFilter === 'Success') {
      return history.filter((h) => h.executionStatus === 'Success');
    }
    if (statusFilter === 'Failed') {
      return history.filter((h) => h.executionStatus !== 'Success');
    }
    return history;
  }, [history, statusFilter]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics Dashboard</h1>
          <p className="page-subtitle">
            Live overview of executed queries, connected databases, and semantic glossary coverage.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={loadDashboard} disabled={loading}>
            <RefreshCw size={16} />
            Refresh
          </button>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/chat')}>
            <MessageSquare size={16} />
            Open AI Analyst
            <ArrowUpRight size={16} />
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1.25rem' }}>
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
            <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 600 }}>Executed Queries</span>
            <span className="badge badge-accent"><Activity size={14} /></span>
          </div>
          <div style={{ fontSize: '1.9rem', fontWeight: 800 }}>{loading ? '—' : stats.total}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            {stats.succeeded} successful executions
          </div>
        </div>

        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
            <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 600 }}>Execution Success Rate</span>
            <span className="badge badge-success"><CheckCircle2 size={14} /></span>
          </div>
          <div style={{ fontSize: '1.9rem', fontWeight: 800, color: 'var(--success-text)' }}>
            {loading ? '—' : `${stats.rate}%`}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Read-only T-SQL validation enabled
          </div>
        </div>

        <div
          className="card card-pad"
          style={{ cursor: 'pointer' }}
          onClick={() => navigate('/glossary')}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
            <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 600 }}>Glossary Terms</span>
            <span className="badge badge-accent"><BookOpen size={14} /></span>
          </div>
          <div style={{ fontSize: '1.9rem', fontWeight: 800 }}>{loading ? '—' : glossaryCount}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--accent-text)', marginTop: '0.25rem' }}>
            Manage semantic definitions →
          </div>
        </div>

        <div
          className="card card-pad"
          style={{ cursor: 'pointer' }}
          onClick={() => navigate('/datasources')}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
            <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 600 }}>Data Sources</span>
            <span className="badge badge-warning"><Database size={14} /></span>
          </div>
          <div style={{ fontSize: '1.9rem', fontWeight: 800 }}>{loading ? '—' : dataSourceCount}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--accent-text)', marginTop: '0.25rem' }}>
            Explore schemas & keys →
          </div>
        </div>
      </div>

      {/* Query Audit Log */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div
          style={{
            padding: '1rem 1.25rem',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Recent Query History</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Audit trail of natural-language questions and executed SQL
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.4rem' }}>
            {['All', 'Success', 'Failed'].map((status) => (
              <button
                key={status}
                type="button"
                className={`btn btn-sm ${statusFilter === status ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setStatusFilter(status)}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Question</th>
                <th>Data Source</th>
                <th>Generated SQL</th>
                <th>Status</th>
                <th>Timestamp</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    Loading query history...
                  </td>
                </tr>
              ) : filteredHistory.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    No queries recorded yet. Start by asking a question in AI Analyst.
                  </td>
                </tr>
              ) : (
                filteredHistory.slice(0, 25).map((item) => {
                  const isOk = item.executionStatus === 'Success';
                  return (
                    <tr key={item.id}>
                      <td style={{ fontWeight: 500, color: 'var(--text-primary)', maxWidth: 260 }}>
                        {item.naturalLanguageQuestion || 'Manual SQL execution'}
                      </td>
                      <td>
                        <span className="badge badge-neutral">{item.dataSource || 'N/A'}</span>
                      </td>
                      <td style={{ maxWidth: 320 }}>
                        <code
                          style={{
                            display: 'block',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            fontSize: '0.78rem',
                            color: 'var(--accent-text)',
                          }}
                          title={item.generatedSQL}
                        >
                          {item.generatedSQL}
                        </code>
                      </td>
                      <td>
                        <span className={`badge ${isOk ? 'badge-success' : 'badge-danger'}`}>
                          {isOk ? 'Success' : 'Failed'}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                        {item.createdAt ? new Date(item.createdAt).toLocaleString() : '—'}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            navigate('/chat', {
                              state: {
                                initialQuestion: item.naturalLanguageQuestion,
                                initialSql: item.generatedSQL,
                              },
                            })
                          }
                        >
                          <Play size={13} /> Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
