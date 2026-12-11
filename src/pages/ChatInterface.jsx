import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Send,
  Bot,
  User as UserIcon,
  Play,
  ShieldCheck,
  Copy,
  Check,
  Download,
  Sparkles,
  Database,
  PanelRightOpen,
  PanelRightClose,
  AlertCircle,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import {
  executeQuery,
  generateSQL,
  getDataSources,
  getDataSourceSchema,
  validateQuery,
} from '../Services/api';
import QueryChart from '../components/QueryChart';

const QUICK_PROMPTS = [
  'What are the top 5 products by list price?',
  'Show total sales by product category',
  'Which customers placed the most orders?',
  'List all active high value products',
];

function exportToCsv(columns, rows, filename = 'query_results.csv') {
  const escape = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };
  const header = columns.map(escape).join(',');
  const body = rows.map((row) => row.map(escape).join(',')).join('\n');
  const blob = new Blob([`${header}\n${body}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ChatInterface() {
  const location = useLocation();

  const [dataSources, setDataSources] = useState([]);
  const [selectedDsId, setSelectedDsId] = useState('');
  const [schemaOpen, setSchemaOpen] = useState(false);
  const [schemaRows, setSchemaRows] = useState([]);
  const [schemaLoading, setSchemaLoading] = useState(false);

  const [input, setInput] = useState('');
  const [generating, setGenerating] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const msgCounterRef = useRef(0);

  const nextId = (prefix) => {
    msgCounterRef.current += 1;
    return `${prefix}-${msgCounterRef.current}`;
  };

  const [messages, setMessages] = useState(() => {
    const initial = [
      {
        id: 'welcome',
        sender: 'ai',
        text: 'Ask a business question in plain English. I will generate T-SQL using your connected schema and Business Glossary so you can review, edit, validate, and execute it safely.',
      },
    ];
    if (location.state?.initialSql) {
      initial.push({
        id: 'prefill',
        sender: 'ai',
        question: location.state.initialQuestion || 'Loaded from Query History',
        text: `Loaded query from history: "${location.state.initialQuestion || 'Custom SQL'}"`,
        sql: location.state.initialSql,
        chartType: 'table',
        suggestions: [],
        schemaContext: '',
        glossaryUsed: false,
        glossaryTermCount: 0,
      });
    }
    return initial;
  });

  useEffect(() => {
    getDataSources()
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : [];
        setDataSources(list);
        if (list.length > 0) {
          const preferred = list.find((d) => d.id === 2) || list[0];
          setSelectedDsId(String(preferred.id));
        }
      })
      .catch(() => setDataSources([]));
  }, []);

  useEffect(() => {
    if (!schemaOpen || !selectedDsId) return;
    let active = true;
    getDataSourceSchema(selectedDsId)
      .then((res) => {
        if (active) setSchemaRows(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) setSchemaRows([]);
      })
      .finally(() => {
        if (active) setSchemaLoading(false);
      });
    return () => {
      active = false;
    };
  }, [schemaOpen, selectedDsId]);

  const groupedSchema = useMemo(() => {
    const map = {};
    schemaRows.forEach((col) => {
      if (!map[col.tableName]) map[col.tableName] = [];
      map[col.tableName].push(col);
    });
    return Object.entries(map);
  }, [schemaRows]);

  const updateMessage = (id, patch) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const handleGenerate = async (promptText) => {
    const question = (typeof promptText === 'string' ? promptText : input).trim();
    if (!question || generating) return;

    if (!selectedDsId) {
      setMessages((prev) => [
        ...prev,
        { id: nextId('err'), sender: 'ai', error: 'Please select or connect a Data Source first.' },
      ]);
      return;
    }

    const userMsgId = nextId('u');
    const aiMsgId = nextId('a');

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, sender: 'user', text: question },
      { id: aiMsgId, sender: 'ai', loading: true, text: 'Generating schema-aware T-SQL...' },
    ]);
    setInput('');
    setGenerating(true);

    try {
      const res = await generateSQL(question, Number(selectedDsId));
      const {
        generatedSQL,
        explanation,
        chartType,
        suggestions,
        schemaContext,
        glossaryUsed,
        glossaryTermCount,
        generationTimeMs,
      } = res.data;

      updateMessage(aiMsgId, {
        loading: false,
        question,
        text: explanation || 'Review or edit the generated T-SQL below, then click Execute Query.',
        sql: generatedSQL,
        chartType: chartType || 'table',
        suggestions: suggestions || [],
        schemaContext: schemaContext || '',
        glossaryUsed: Boolean(glossaryUsed),
        glossaryTermCount: glossaryTermCount || 0,
        generationTimeMs: generationTimeMs || 0,
        validation: null,
        execResult: null,
        execError: null,
      });
    } catch (err) {
      const msg = err.response?.data?.message;
      const detail = err.response?.data?.detail;
      updateMessage(aiMsgId, {
        loading: false,
        text: '',
        error: detail ? `${msg ? `${msg} — ` : ''}${detail}` : (msg || err.message),
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleValidate = async (msg) => {
    updateMessage(msg.id, { validating: true, validation: null });
    try {
      const res = await validateQuery(msg.sql || '');
      updateMessage(msg.id, {
        validating: false,
        validation: res.data,
      });
    } catch (err) {
      updateMessage(msg.id, {
        validating: false,
        validation: {
          isValid: false,
          message: err.response?.data?.message || 'Validation failed.',
        },
      });
    }
  };

  const handleExecute = async (msg) => {
    if (!selectedDsId) return;
    updateMessage(msg.id, { executing: true, execError: null });

    try {
      const res = await executeQuery(msg.sql || '', Number(selectedDsId), {
        naturalLanguageQuestion: msg.question || '',
        schemaContext: msg.schemaContext || '',
        glossaryUsed: msg.glossaryUsed || false,
        glossaryTermCount: msg.glossaryTermCount || 0,
      });
      updateMessage(msg.id, {
        executing: false,
        validation: { isValid: true, message: 'Read-only check passed & executed.' },
        execResult: res.data,
      });
    } catch (err) {
      updateMessage(msg.id, {
        executing: false,
        execError:
          err.response?.data?.detail ||
          err.response?.data?.message ||
          'Query execution failed.',
      });
    }
  };

  const handleCopySql = (id, sql) => {
    navigator.clipboard.writeText(sql || '');
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Header & Data Source Controls */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Glass-Box AI Analyst</h1>
          <p className="page-subtitle">
            Generate T-SQL from natural language, inspect or edit the query, validate safety, and visualize results.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Database size={16} style={{ color: 'var(--accent-text)' }} />
            <select
              className="select"
              style={{ width: 'auto', minWidth: 210 }}
              value={selectedDsId}
              onChange={(e) => {
                if (schemaOpen) setSchemaLoading(true);
                setSelectedDsId(e.target.value);
              }}
              aria-label="Select target data source"
            >
              {dataSources.length === 0 ? (
                <option value="">No data sources available</option>
              ) : (
                dataSources.map((ds) => (
                  <option key={ds.id} value={ds.id}>
                    {ds.alias} ({ds.tableCount} tables)
                  </option>
                ))
              )}
            </select>
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              const nextOpen = !schemaOpen;
              if (nextOpen && selectedDsId) setSchemaLoading(true);
              setSchemaOpen(nextOpen);
            }}
            disabled={!selectedDsId}
          >
            {schemaOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
            <span>{schemaOpen ? 'Hide Schema' : 'Schema Reference'}</span>
          </button>
        </div>
      </div>

      {/* Main Split: Chat + Optional Schema Drawer */}
      <div className={schemaOpen ? 'chat-grid' : undefined}>
        {/* Chat Card */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', minHeight: '72vh' }}>
          {/* Messages */}
          <div
            style={{
              flex: 1,
              padding: '1.25rem',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.1rem',
            }}
          >
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  style={{
                    display: 'flex',
                    gap: '0.75rem',
                    alignItems: 'flex-start',
                    alignSelf: isUser ? 'flex-end' : 'flex-start',
                    width: isUser ? 'auto' : '100%',
                    maxWidth: isUser ? '75%' : '100%',
                  }}
                >
                  {!isUser && (
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        background: 'var(--accent)',
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Bot size={18} />
                    </div>
                  )}

                  <div
                    style={{
                      flex: 1,
                      padding: '1rem 1.15rem',
                      borderRadius: 12,
                      background: isUser ? 'var(--accent)' : 'var(--bg-surface-elevated)',
                      color: isUser ? '#ffffff' : 'var(--text-primary)',
                      border: isUser ? 'none' : '1px solid var(--border-subtle)',
                    }}
                  >
                    {msg.text && <p style={{ fontSize: '0.92rem' }}>{msg.text}</p>}

                    {msg.error && (
                      <div className="alert alert-error" style={{ marginTop: msg.text ? '0.65rem' : 0 }}>
                        <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                        <span>{msg.error}</span>
                      </div>
                    )}

                    {/* Glass-Box SQL Review & Editor */}
                    {msg.sql !== undefined && !msg.loading && (
                      <div style={{ marginTop: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {/* Telemetry Badges */}
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
                          <span className={`badge ${msg.glossaryUsed ? 'badge-success' : 'badge-neutral'}`}>
                            <BookOpen size={12} />
                            {msg.glossaryUsed
                              ? `Glossary Applied (${msg.glossaryTermCount} terms)`
                              : 'Schema-Only'}
                          </span>
                          {msg.generationTimeMs > 0 && (
                            <span className="badge badge-neutral">
                              AI: {Math.round(msg.generationTimeMs)} ms
                            </span>
                          )}
                          <span className="badge badge-accent">
                            Suggested Chart: {msg.chartType}
                          </span>
                        </div>

                        {/* Editable T-SQL */}
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                              Glass-Box T-SQL Editor (Review or Edit before Execution)
                            </span>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleCopySql(msg.id, msg.sql)}
                            >
                              {copiedId === msg.id ? <Check size={13} /> : <Copy size={13} />}
                              {copiedId === msg.id ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                          <textarea
                            className="sql-editor"
                            value={msg.sql}
                            onChange={(e) => updateMessage(msg.id, { sql: e.target.value, validation: null })}
                            aria-label="Editable SQL query"
                          />
                        </div>

                        {/* Action Buttons */}
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', alignItems: 'center' }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleValidate(msg)}
                            disabled={msg.validating || !msg.sql?.trim()}
                          >
                            <ShieldCheck size={15} />
                            {msg.validating ? 'Validating...' : 'Validate Safety'}
                          </button>

                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => handleExecute(msg)}
                            disabled={msg.executing || !msg.sql?.trim()}
                          >
                            <Play size={14} />
                            {msg.executing ? 'Executing...' : 'Execute Read-Only Query'}
                          </button>

                          {msg.execResult && msg.execResult.rows?.length > 0 && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() =>
                                exportToCsv(msg.execResult.columns, msg.execResult.rows)
                              }
                            >
                              <Download size={14} />
                              Export CSV ({msg.execResult.rowCount} rows)
                            </button>
                          )}
                        </div>

                        {/* Validation Status */}
                        {msg.validation && (
                          <div className={`alert ${msg.validation.isValid ? 'alert-success' : 'alert-error'}`}>
                            {msg.validation.isValid ? (
                              <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                            ) : (
                              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                            )}
                            <span>{msg.validation.message}</span>
                          </div>
                        )}

                        {/* Execution Error */}
                        {msg.execError && (
                          <div className="alert alert-error">
                            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                            <span>{msg.execError}</span>
                          </div>
                        )}

                        {/* Chart + Data Table Visualization */}
                        {msg.execResult && (
                          <QueryChart
                            columns={msg.execResult.columns}
                            rows={msg.execResult.rows}
                            recommendedType={msg.chartType}
                          />
                        )}

                        {/* Follow-up Suggestions */}
                        {msg.suggestions && msg.suggestions.length > 0 && (
                          <div style={{ marginTop: '0.35rem' }}>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '0.4rem', fontWeight: 600 }}>
                              Follow-up Questions
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                              {msg.suggestions.map((s, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => handleGenerate(s)}
                                >
                                  <Sparkles size={12} /> {s}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        background: 'var(--bg-hover)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-strong)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <UserIcon size={18} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Quick Prompt Bar */}
          <div
            style={{
              padding: '0.7rem 1.25rem',
              borderTop: '1px solid var(--border-subtle)',
              background: 'var(--bg-subtle)',
              display: 'flex',
              gap: '0.5rem',
              overflowX: 'auto',
            }}
          >
            {QUICK_PROMPTS.map((qp, idx) => (
              <button
                key={idx}
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ whiteSpace: 'nowrap' }}
                onClick={() => handleGenerate(qp)}
                disabled={generating}
              >
                <Sparkles size={12} /> {qp}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleGenerate();
            }}
            style={{
              padding: '1rem 1.25rem',
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              gap: '0.65rem',
            }}
          >
            <input
              type="text"
              className="input"
              placeholder="Ask a business question (e.g., Show top 5 products by revenue)..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={generating}
            />
            <button type="submit" className="btn btn-primary" disabled={generating || !input.trim()}>
              <Send size={17} />
              <span>{generating ? 'Thinking...' : 'Generate'}</span>
            </button>
          </form>
        </div>

        {/* Collapsible Schema Reference Panel */}
        {schemaOpen && (
          <aside className="card card-pad" style={{ maxHeight: '72vh', overflowY: 'auto' }}>
            <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.25rem' }}>
              Connected Schema
            </div>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.9rem' }}>
              Tables & columns available for AI SQL generation
            </p>

            {schemaLoading ? (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Loading schema...</p>
            ) : groupedSchema.length === 0 ? (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No schema columns found.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {groupedSchema.map(([tableName, cols]) => (
                  <div
                    key={tableName}
                    style={{
                      padding: '0.65rem',
                      borderRadius: 9,
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--accent-text)', marginBottom: '0.4rem' }}>
                      {tableName}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      {cols.map((col) => (
                        <div
                          key={col.columnName}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            gap: '0.4rem',
                            fontSize: '0.76rem',
                          }}
                        >
                          <span style={{ color: 'var(--text-primary)' }}>
                            {col.columnName}
                            {col.isPrimaryKey && (
                              <span className="badge badge-warning" style={{ marginLeft: 5, fontSize: '0.65rem', padding: '0 0.35rem' }}>
                                PK
                              </span>
                            )}
                            {col.foreignKeyTable && (
                              <span className="badge badge-accent" style={{ marginLeft: 5, fontSize: '0.65rem', padding: '0 0.35rem' }}>
                                FK
                              </span>
                            )}
                          </span>
                          <span style={{ color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                            {col.dataType}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
