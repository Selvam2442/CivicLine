import { useEffect, useState } from 'react';
import { Database, Search } from 'lucide-react';
import { api } from '../api';
import { SectionHeader } from './AnimatedCounter';

export default function DatasetExplorerSection({ agencies }) {
  const [filters, setFilters] = useState({
    borough: 'ALL',
    agency: 'ALL',
    channel: 'ALL',
    status: 'ALL',
    search: '',
    page: 1,
    limit: 10,
  });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      api
        .explorer(filters)
        .then(setData)
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 180);
    return () => clearTimeout(t);
  }, [filters]);

  return (
    <section id="explorer" className="py-20 border-t border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Live CSV Query Engine • GET /api/explorer"
          title="Live 229,172-Row Dataset Explorer"
          subtitle="Filter the real October 2026 CivicLine dataset directly through the FastAPI backend. Every slice recalculates weighted volume, closure rate, and median speed on the fly."
          accent="cyan"
        />

        <div className="glass-panel rounded-2xl p-6">
          {/* Controls */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search complaint, descriptor, board, summary..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
                className="w-full rounded-xl bg-slate-950 border border-white/15 pl-9 pr-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <select
              value={filters.borough}
              onChange={(e) => setFilters({ ...filters, borough: e.target.value, page: 1 })}
              className="rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-sm text-white"
            >
              <option value="ALL">All Boroughs</option>
              {['Brooklyn', 'Queens', 'Manhattan', 'Bronx', 'Staten Island', 'Unspecified'].map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>

            <select
              value={filters.agency}
              onChange={(e) => setFilters({ ...filters, agency: e.target.value, page: 1 })}
              className="rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-sm text-white"
            >
              <option value="ALL">All 14 Agencies</option>
              {(agencies || []).map((a) => (
                <option key={a.agency} value={a.agency}>{a.agency}</option>
              ))}
            </select>

            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
              className="rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-sm text-white"
            >
              <option value="ALL">All Statuses</option>
              {['Closed', 'Open', 'In Progress', 'Assigned', 'Pending'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {/* Live Slice Summary Strip */}
          {data && (
            <div className="flex flex-wrap items-center justify-between gap-4 p-3.5 rounded-xl bg-slate-950/80 border border-cyan-400/20 mb-5 text-xs font-mono">
              <div className="flex flex-wrap gap-5">
                <span className="text-slate-300">
                  Raw Rows: <strong className="text-white">{data.raw_count.toLocaleString()}</strong>
                </span>
                <span className="text-cyan-300">
                  Weighted Volume: <strong>{data.weighted_count.toLocaleString()}</strong>
                </span>
                <span className="text-emerald-300">
                  Closure Rate: <strong>{data.closure_rate_pct}%</strong>
                </span>
                <span className="text-violet-300">
                  Median Res: <strong>{data.median_res_hours !== null ? `${data.median_res_hours}h` : '—'}</strong>
                </span>
              </div>
              <span className="text-slate-500 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5" />
                {loading ? 'Querying CSV...' : `Page ${data.page}`}
              </span>
            </div>
          )}

          {/* Data Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400 font-mono uppercase">
                  <th className="py-2.5 pr-3">ID / Wt</th>
                  <th className="py-2.5 pr-3">Agency</th>
                  <th className="py-2.5 pr-3">Complaint & Descriptor</th>
                  <th className="py-2.5 pr-3">Location</th>
                  <th className="py-2.5 pr-3">Channel</th>
                  <th className="py-2.5 pr-3">Status & Hrs</th>
                  <th className="py-2.5">Resolution Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {(data?.records || []).map((r) => (
                  <tr key={r.unique_key} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-3 font-mono text-slate-300 whitespace-nowrap">
                      {r.unique_key}
                      <span className="ml-1.5 px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-cyan-300">
                        x{r.sample_weight}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-mono font-bold text-white">{r.agency}</td>
                    <td className="py-2.5 pr-3">
                      <div className="text-slate-100 font-medium">{r.complaint_type}</div>
                      <div className="text-slate-500 text-[11px]">{r.descriptor || '—'}</div>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-300 whitespace-nowrap">
                      <div>{r.borough}</div>
                      <div className="text-[11px] text-slate-500">{r.community_board}</div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-slate-300">{r.channel}</td>
                    <td className="py-2.5 pr-3 font-mono whitespace-nowrap">
                      <span className={r.status === 'Closed' ? 'text-emerald-300' : 'text-amber-300'}>
                        {r.status}
                      </span>
                      <div className="text-slate-400 text-[11px]">
                        {r.resolution_hours !== null ? `${r.resolution_hours}h` : '—'}
                      </div>
                    </td>
                    <td className="py-2.5 text-slate-400 max-w-xs truncate" title={r.resolution_summary || ''}>
                      {r.resolution_summary || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {data && (
            <div className="mt-4 flex items-center justify-between text-xs font-mono">
              <button
                disabled={filters.page <= 1}
                onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-slate-300 disabled:opacity-40 cursor-pointer"
              >
                ← Previous
              </button>
              <span className="text-slate-400">
                Showing {(filters.page - 1) * filters.limit + 1}–{Math.min(filters.page * filters.limit, data.raw_count)} of{' '}
                {data.raw_count.toLocaleString()} matching rows
              </span>
              <button
                disabled={filters.page * filters.limit >= data.raw_count}
                onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-slate-300 disabled:opacity-40 cursor-pointer"
              >
                Next →
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
