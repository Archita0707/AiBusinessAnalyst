import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { BarChart3, TrendingUp, PieChart as PieIcon, Table as TableIcon, Hash } from 'lucide-react';

const CHART_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];

function isNumericValue(val) {
  if (val === null || val === undefined || val === '' || typeof val === 'boolean') return false;
  return Number.isFinite(Number(val));
}

export default function QueryChart({ columns = [], rows = [], recommendedType = 'table' }) {
  const initialMode = useMemo(() => {
    if (rows.length === 1 && columns.length === 1 && isNumericValue(rows[0]?.[0])) {
      return 'kpi';
    }
    const norm = (recommendedType || 'table').toLowerCase();
    return ['bar', 'line', 'pie', 'table'].includes(norm) ? norm : 'table';
  }, [columns.length, recommendedType, rows]);

  const [mode, setMode] = useState(initialMode);

  const { dataObjects, labelKey, numericKeys } = useMemo(() => {
    if (!columns.length || !rows.length) {
      return { dataObjects: [], labelKey: '', numericKeys: [] };
    }

    const objects = rows.map((row) => {
      const obj = {};
      columns.forEach((col, idx) => {
        const raw = row[idx];
        obj[col] = isNumericValue(raw) ? Number(raw) : raw ?? '';
      });
      return obj;
    });

    const detectedNumeric = columns.filter((col, idx) => {
      const sample = rows.slice(0, 10).map((r) => r[idx]).filter((v) => v !== null && v !== undefined);
      return sample.length > 0 && sample.every((v) => isNumericValue(v));
    });

    const detectedLabel =
      columns.find((col) => !detectedNumeric.includes(col)) || columns[0];

    return {
      dataObjects: objects,
      labelKey: detectedLabel,
      numericKeys: detectedNumeric,
    };
  }, [columns, rows]);

  if (!columns.length) return null;

  const canRenderChart = numericKeys.length > 0 && dataObjects.length > 0;
  const isSingleKpi = rows.length === 1 && columns.length === 1;
  const activeMode = !canRenderChart && mode !== 'table' ? 'table' : mode;

  const chartObjects = dataObjects.slice(0, 30);

  return (
    <div style={{ marginTop: '0.85rem' }}>
      {/* View Switcher */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.75rem', alignItems: 'center' }}>
        {isSingleKpi && (
          <button
            type="button"
            className={`btn btn-sm ${activeMode === 'kpi' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setMode('kpi')}
          >
            <Hash size={14} /> KPI
          </button>
        )}
        {canRenderChart && (
          <>
            <button
              type="button"
              className={`btn btn-sm ${activeMode === 'bar' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setMode('bar')}
            >
              <BarChart3 size={14} /> Bar
            </button>
            <button
              type="button"
              className={`btn btn-sm ${activeMode === 'line' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setMode('line')}
            >
              <TrendingUp size={14} /> Line
            </button>
            <button
              type="button"
              className={`btn btn-sm ${activeMode === 'pie' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setMode('pie')}
            >
              <PieIcon size={14} /> Pie
            </button>
          </>
        )}
        <button
          type="button"
          className={`btn btn-sm ${activeMode === 'table' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setMode('table')}
        >
          <TableIcon size={14} /> Table ({rows.length})
        </button>
      </div>

      {/* KPI Card */}
      {activeMode === 'kpi' && isSingleKpi && (
        <div className="card card-pad" style={{ background: 'var(--bg-subtle)', textAlign: 'center', padding: '1.5rem' }}>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.35rem', fontWeight: 600 }}>
            {columns[0]}
          </div>
          <div style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--accent-text)' }}>
            {isNumericValue(rows[0][0])
              ? Number(rows[0][0]).toLocaleString(undefined, { maximumFractionDigits: 2 })
              : String(rows[0][0] ?? '—')}
          </div>
        </div>
      )}

      {/* Bar Chart */}
      {activeMode === 'bar' && canRenderChart && (
        <div className="card card-pad" style={{ background: 'var(--bg-subtle)', height: 300 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartObjects} margin={{ top: 10, right: 16, left: 4, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
              <XAxis dataKey={labelKey} stroke="var(--chart-axis)" tick={{ fontSize: 12 }} />
              <YAxis stroke="var(--chart-axis)" tick={{ fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-strong)',
                  borderRadius: 8,
                  color: 'var(--text-primary)',
                }}
              />
              <Legend />
              {numericKeys.map((key, idx) => (
                <Bar key={key} dataKey={key} fill={CHART_COLORS[idx % CHART_COLORS.length]} radius={[6, 6, 0, 0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Line Chart */}
      {activeMode === 'line' && canRenderChart && (
        <div className="card card-pad" style={{ background: 'var(--bg-subtle)', height: 300 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartObjects} margin={{ top: 10, right: 16, left: 4, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
              <XAxis dataKey={labelKey} stroke="var(--chart-axis)" tick={{ fontSize: 12 }} />
              <YAxis stroke="var(--chart-axis)" tick={{ fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-strong)',
                  borderRadius: 8,
                  color: 'var(--text-primary)',
                }}
              />
              <Legend />
              {numericKeys.map((key, idx) => (
                <Line
                  key={key}
                  type="monotone"
                  dataKey={key}
                  stroke={CHART_COLORS[idx % CHART_COLORS.length]}
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Pie Chart */}
      {activeMode === 'pie' && canRenderChart && (
        <div className="card card-pad" style={{ background: 'var(--bg-subtle)', height: 300 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartObjects.slice(0, 10)}
                dataKey={numericKeys[0]}
                nameKey={labelKey}
                cx="50%"
                cy="50%"
                outerRadius={95}
                label
              >
                {chartObjects.slice(0, 10).map((_, idx) => (
                  <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-strong)',
                  borderRadius: 8,
                  color: 'var(--text-primary)',
                }}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Table View */}
      {activeMode === 'table' && (
        <div className="card" style={{ overflow: 'hidden' }}>
          {rows.length === 0 ? (
            <div style={{ padding: '1.25rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              Query executed successfully and returned 0 rows.
            </div>
          ) : (
            <div className="table-wrap" style={{ maxHeight: 340 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    {columns.map((col, idx) => (
                      <th key={idx}>{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 200).map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx}>{cell === null || cell === undefined ? 'NULL' : String(cell)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {rows.length > 200 && (
            <div style={{ padding: '0.5rem 1rem', fontSize: '0.78rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)' }}>
              Showing first 200 of {rows.length} rows. Use Export CSV for full results.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
