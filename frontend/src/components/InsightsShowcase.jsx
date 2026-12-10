import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  AlertOctagon,
  Flame,
  GitBranch,
  Radar,
  ShieldAlert,
  Smartphone,
  Zap,
} from 'lucide-react';
import { SectionHeader } from './AnimatedCounter';

const TABS = [
  { id: 'paradox', label: 'Speed vs. Substance', icon: ShieldAlert },
  { id: 'simpson', label: "Channel Simpson's Paradox", icon: Smartphone },
  { id: 'backlog', label: 'Quiet Backlog Crisis', icon: AlertOctagon },
  { id: 'temporal', label: 'Heat Surge & Burst Storms', icon: Flame },
  { id: 'noise', label: 'Split-Agency Maze', icon: GitBranch },
];

export default function InsightsShowcase({ insights, channels, agencies, timeseries }) {
  const [activeTab, setActiveTab] = useState('paradox');
  const [selectedAgencyChannel, setSelectedAgencyChannel] = useState('HPD');
  const [hoverDayIdx, setHoverDayIdx] = useState(null);

  if (!insights) return null;

  const daily = timeseries?.daily || [];
  const hourly = timeseries?.hourly || [];
  const maxDaily = Math.max(...daily.map((d) => d.total_weighted), 1);

  return (
    <section id="insights" className="py-20 border-t border-white/5 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Slide 2 • Independent & Deep Insights"
          title="Five Hidden Patterns Inside CivicLine"
          subtitle="Click each analytical lens below to explore original findings uncovered by cross-tabulating sample weights, resolution texts, channels, and hourly bursts."
          accent="cyan"
        />

        {/* Animated Tab Selector */}
        <div className="flex flex-wrap gap-2 mb-8">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 transition-all cursor-pointer ${
                  active
                    ? 'text-slate-950 font-semibold'
                    : 'glass-panel text-slate-300 hover:text-white hover:border-cyan-400/30'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="insight-tab-bg"
                    transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Tab Content Panel */}
        <AnimatePresence mode="wait">
          {activeTab === 'paradox' && (
            <motion.div
              key="paradox"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="grid lg:grid-cols-2 gap-6"
            >
              {/* NYPD Phantom Speed */}
              <div className="glass-panel rounded-2xl p-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="px-2.5 py-1 rounded-md bg-cyan-500/15 text-cyan-300 font-mono text-xs">
                    NYPD • 157,312 Weighted Requests
                  </span>
                  <span className="font-mono text-xs text-emerald-300">99.99% Closed • 1.34h Median</span>
                </div>
                <h3 className="text-xl font-bold text-white">The "Fast Closure" Illusion</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  NYPD appears hyper-efficient on surface KPIs, closing virtually 100% of complaints in 80 minutes. Yet parsing all{' '}
                  <strong className="text-white">39,326 closed NYPD summaries</strong> shows only <strong className="text-emerald-300">13.03%</strong> confirmed a violation.
                </p>

                <div className="mt-6 space-y-3.5">
                  {insights.nypd_outcomes.map((row, idx) => {
                    const colors = [
                      'from-amber-500 to-orange-500',
                      'from-emerald-400 to-teal-500',
                      'from-rose-400 to-pink-500',
                      'from-violet-400 to-indigo-500',
                      'from-slate-400 to-slate-500',
                    ];
                    return (
                      <div key={row.bucket}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-200 font-medium">{row.bucket}</span>
                          <span className="font-mono text-slate-300">
                            {row.pct}% ({row.weighted_count.toLocaleString()} wt)
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-slate-950 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${row.pct}%` }}
                            transition={{ duration: 0.65, delay: idx * 0.06 }}
                            className={`h-full rounded-full bg-gradient-to-r ${colors[idx % colors.length]}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* HPD Access Denied & Duplicates */}
              <div className="glass-panel rounded-2xl p-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="px-2.5 py-1 rounded-md bg-violet-500/15 text-violet-300 font-mono text-xs">
                    HPD • 80,279 Requests
                  </span>
                  <span className="font-mono text-xs text-amber-300">86.55% Closed • 106.0h Median</span>
                </div>
                <h3 className="text-xl font-bold text-white">39% Wasted Field Effort</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  Among HPD's <strong className="text-white">69,485 closed</strong> housing complaints, nearly{' '}
                  <strong className="text-amber-300">1 in 3 (31.01%)</strong> closed because inspectors could not gain entry, and another{' '}
                  <strong className="text-rose-300">7.94%</strong> were building-wide duplicates.
                </p>

                <div className="mt-6 space-y-3.5">
                  {insights.hpd_outcomes.map((row, idx) => {
                    const colors = [
                      'from-cyan-400 to-sky-500',
                      'from-amber-400 to-rose-500',
                      'from-fuchsia-400 to-pink-500',
                      'from-slate-400 to-slate-500',
                      'from-emerald-400 to-teal-500',
                    ];
                    return (
                      <div key={row.bucket}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-200 font-medium">{row.bucket}</span>
                          <span className="font-mono text-slate-300">
                            {row.pct}% ({row.raw_count.toLocaleString()})
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-slate-950 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${row.pct}%` }}
                            transition={{ duration: 0.65, delay: idx * 0.06 }}
                            className={`h-full rounded-full bg-gradient-to-r ${colors[idx % colors.length]}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'simpson' && (
            <motion.div
              key="simpson"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="grid lg:grid-cols-12 gap-6"
            >
              <div className="lg:col-span-5 glass-panel rounded-2xl p-6">
                <div className="text-xs font-mono uppercase text-amber-300 mb-2">Naive Citywide Illusion</div>
                <h3 className="text-xl font-bold text-white">Why Mobile Looks 9x Faster</h3>
                <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                  Across all agencies, Mobile median resolution is <strong className="text-cyan-300">5.49h</strong> vs Online{' '}
                  <strong className="text-slate-200">50.23h</strong>. Why? <strong className="text-white">78.6%</strong> of Mobile traffic goes straight to NYPD!
                </p>

                <div className="mt-5 space-y-3">
                  {(channels?.channels || []).slice(0, 4).map((c) => (
                    <div key={c.channel} className="p-3 rounded-xl bg-slate-950/70 border border-white/5">
                      <div className="flex justify-between items-center text-xs mb-1">
                        <span className="font-semibold text-white">
                          {c.channel}{' '}
                          <span className="text-slate-500 font-normal">({c.weighted_share_pct}% share)</span>
                        </span>
                        <span className="font-mono text-cyan-300">{c.median_res_hours}h median</span>
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>NYPD Share: {c.nypd_share_pct}%</span>
                        <span>Closure: {c.closure_rate_pct}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7 glass-panel rounded-2xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <div className="text-xs font-mono uppercase text-emerald-300">Stratified Within-Agency Reality</div>
                    <h3 className="text-xl font-bold text-white">Simpson's Paradox Exposed</h3>
                  </div>
                  <div className="flex gap-1.5">
                    {['HPD', 'NYPD', 'DSNY', 'DOT', 'DEP'].map((ag) => (
                      <button
                        key={ag}
                        onClick={() => setSelectedAgencyChannel(ag)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-mono cursor-pointer transition-all ${
                          selectedAgencyChannel === ag
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                            : 'bg-slate-900 text-slate-400 border border-white/10 hover:text-white'
                        }`}
                      >
                        {ag}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  {(insights.within_agency_channels[selectedAgencyChannel] || []).map((row) => {
                    const maxH = Math.max(
                      ...(insights.within_agency_channels[selectedAgencyChannel] || []).map((r) => r.median_res_hours || 1),
                      1
                    );
                    return (
                      <div key={row.channel}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-mono text-white">
                            {row.channel}{' '}
                            <span className="text-slate-400">({row.weighted_count.toLocaleString()} wt • {row.closure_rate_pct}% closed)</span>
                          </span>
                          <span className="font-mono font-semibold text-emerald-300">{row.median_res_hours}h</span>
                        </div>
                        <div className="h-3 rounded-full bg-slate-950 overflow-hidden">
                          <motion.div
                            key={`${selectedAgencyChannel}-${row.channel}`}
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.max(((row.median_res_hours || 0) / maxH) * 100, 3)}%` }}
                            transition={{ duration: 0.5 }}
                            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5 p-4 rounded-xl bg-cyan-500/10 border border-cyan-400/25 text-xs text-slate-200 leading-relaxed">
                  <strong className="text-cyan-300">Bombshell Discovery (HPD Mobile Funnel):</strong> 100.0% of HPD's 4,677 Mobile requests are{' '}
                  <code className="text-cyan-200">Heat/Hot Water</code>! When comparing strictly within{' '}
                  <code>Heat/Hot Water</code>, Mobile is <strong>36.13h</strong> vs Online <strong>41.15h</strong> (only a 5h edge), while Mobile closure rate (<strong>86.81%</strong>) actually trails Online (<strong>90.68%</strong>). Meanwhile, <strong>100% of DOB</strong> and <strong>55.8% of DOT</strong> requests log as <code className="text-rose-300">Unknown</code> channel.
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'backlog' && (
            <motion.div
              key="backlog"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="glass-panel rounded-2xl p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="text-xl font-bold text-white">The Quiet Backlog Crisis: 5 Low-Closure Agencies</h3>
                  <p className="text-sm text-slate-400 mt-1">
                    While NYPD & DHS close ~100% within hours, 22,681 requests across 5 agencies face severe closure bottlenecks as of Dec 3, 2026.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-rose-500/15 border border-rose-400/30 text-rose-300 text-xs font-mono">
                  Closure Rate &lt; 70%
                </span>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {(agencies || [])
                  .filter((a) => a.closure_rate_pct < 75)
                  .sort((a, b) => a.closure_rate_pct - b.closure_rate_pct)
                  .map((a, idx) => (
                    <motion.div
                      key={a.agency}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="p-4 rounded-xl bg-slate-950/75 border border-rose-500/20 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-lg text-white">{a.agency}</span>
                          <span className="font-mono text-sm font-bold text-rose-400">{a.closure_rate_pct}% closed</span>
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">{a.full_name}</div>
                        <div className="mt-3 h-2 rounded-full bg-slate-900 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.max(a.closure_rate_pct, 2)}%` }}
                            transition={{ duration: 0.7 }}
                            className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-400"
                          />
                        </div>
                      </div>
                      <div className="mt-4 pt-3 border-t border-white/5 flex justify-between text-xs text-slate-400 font-mono">
                        <span>{a.weighted_count.toLocaleString()} reqs</span>
                        <span>Med: {a.median_res_hours ? `${a.median_res_hours}h` : 'Never Closed'}</span>
                      </div>
                      <div className="mt-1.5 text-[11px] text-slate-400 truncate">
                        Top: <span className="text-slate-200">{a.top_complaints?.[0]?.name}</span>
                      </div>
                    </motion.div>
                  ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'temporal' && (
            <motion.div
              key="temporal"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="grid lg:grid-cols-12 gap-6"
            >
              {/* Daily Oct Trend SVG */}
              <div className="lg:col-span-7 glass-panel rounded-2xl p-6">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Activity className="w-4 h-4 text-cyan-400" />
                    October 2026 Daily Demand & Heat Season Surge
                  </h3>
                  <span className="text-xs font-mono text-amber-300">Heat: 229 → 1,672/day (7.3x)</span>
                </div>
                <p className="text-xs text-slate-400 mb-4">
                  Hover over any day to inspect total weighted demand vs. Heat/Hot Water spike (Oct 1 is NYC's official Heat Season launch).
                </p>

                <div className="relative h-56 w-full">
                  <svg viewBox="0 0 620 200" className="w-full h-full overflow-visible">
                    {/* Grid lines */}
                    {[0, 0.25, 0.5, 0.75, 1].map((t) => (
                      <line
                        key={t}
                        x1="0"
                        y1={180 - t * 160}
                        x2="620"
                        y2={180 - t * 160}
                        stroke="rgba(148,163,184,0.1)"
                        strokeDasharray="3 3"
                      />
                    ))}
                    {/* Bars for total & heat */}
                    {daily.map((d, i) => {
                      const x = (i / Math.max(daily.length, 1)) * 610 + 4;
                      const w = 14;
                      const totalH = (d.total_weighted / maxDaily) * 160;
                      const heatH = (d.heat_hot_water / maxDaily) * 160;
                      const isHovered = hoverDayIdx === i;
                      return (
                        <g
                          key={d.day}
                          onMouseEnter={() => setHoverDayIdx(i)}
                          onMouseLeave={() => setHoverDayIdx(null)}
                          className="cursor-pointer"
                        >
                          <rect
                            x={x}
                            y={180 - totalH}
                            width={w}
                            height={totalH}
                            rx="3"
                            fill={isHovered ? '#38bdf8' : 'rgba(34, 211, 238, 0.28)'}
                          />
                          <rect
                            x={x}
                            y={180 - heatH}
                            width={w}
                            height={heatH}
                            rx="3"
                            fill={isHovered ? '#fbbf24' : 'rgba(245, 158, 11, 0.85)'}
                          />
                        </g>
                      );
                    })}
                  </svg>
                  {hoverDayIdx !== null && daily[hoverDayIdx] && (
                    <div className="absolute top-1 right-2 px-3 py-2 rounded-xl bg-slate-950/95 border border-cyan-400/30 text-xs font-mono shadow-xl">
                      <div className="text-cyan-300 font-bold">{daily[hoverDayIdx].day}</div>
                      <div>Total Weighted: {daily[hoverDayIdx].total_weighted.toLocaleString()}</div>
                      <div className="text-amber-300">Heat/Hot Water: {daily[hoverDayIdx].heat_hot_water.toLocaleString()}</div>
                      <div className="text-slate-400">NYPD Weighted: {daily[hoverDayIdx].nypd_weighted.toLocaleString()}</div>
                    </div>
                  )}
                </div>

                {/* Diurnal Mini Strip */}
                <div className="mt-4 pt-4 border-t border-white/10">
                  <div className="text-xs font-mono text-slate-400 mb-2">
                    24-Hour Diurnal Signature (Noise peaks 22:00–00:00 • Heat/Water peaks 08:00–10:00)
                  </div>
                  <div className="grid grid-cols-24 gap-1 h-10 items-end">
                    {hourly.map((h) => {
                      const maxH = Math.max(...hourly.map((x) => x.total_weighted), 1);
                      const pct = Math.max((h.total_weighted / maxH) * 100, 10);
                      return (
                        <div
                          key={h.hour}
                          title={`${h.hour}:00 — ${h.total_weighted.toLocaleString()} wt (Noise: ${h.noise_weighted.toLocaleString()}, Heat: ${h.heat_weighted.toLocaleString()})`}
                          style={{ height: `${pct}%` }}
                          className={`rounded-t ${
                            h.hour >= 21 || h.hour <= 1 ? 'bg-violet-400/80' : 'bg-cyan-400/70'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Burst Storms Table */}
              <div className="lg:col-span-5 glass-panel rounded-2xl p-6">
                <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-2">
                  <Zap className="w-4 h-4 text-amber-400" />
                  Top Incident Burst Storms
                </h3>
                <p className="text-xs text-slate-400 mb-4">
                  <strong className="text-white">2,377</strong> 1-hour Community Board buckets experienced ≥5 identical reports — single utility/building events spawning duplicate dispatch floods:
                </p>

                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {insights.burst_events.slice(0, 8).map((b, i) => (
                    <div
                      key={`${b['Community Board']}-${b.HourBucket}-${i}`}
                      className="p-3 rounded-xl bg-slate-950/75 border border-white/5 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs font-semibold text-white">
                          {b['Community Board']} • <span className="text-cyan-300">{b['Complaint Type']}</span>
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                          {b.HourBucket} ({b.Agency})
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/30 font-mono text-xs font-bold text-amber-300 shrink-0">
                        {b.raw_count} / hr
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'noise' && (
            <motion.div
              key="noise"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="grid lg:grid-cols-2 gap-6"
            >
              <div className="glass-panel rounded-2xl p-6">
                <h3 className="text-xl font-bold text-white flex items-center gap-2 mb-2">
                  <Radar className="w-5 h-5 text-violet-400" />
                  8 Noise Categories → 3 Different Agencies
                </h3>
                <p className="text-xs text-slate-400 mb-4">
                  Depending on which subtle Noise label a resident selects, resolution time jumps from <strong className="text-cyan-300">1 hour</strong> (NYPD) to <strong className="text-amber-300">72.9 hours</strong> (DEP) to <strong className="text-rose-300">0% ever closed</strong> (EDC).
                </p>
                <div className="space-y-2.5">
                  {insights.noise_family.map((n) => (
                    <div
                      key={`${n.complaint_type}-${n.agency}`}
                      className="p-3 rounded-xl bg-slate-950/75 border border-white/5 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-white">{n.complaint_type}</div>
                        <div className="font-mono text-slate-400">
                          Agency: <span className="text-cyan-300">{n.agency}</span> • {n.weighted_count.toLocaleString()} wt
                        </div>
                      </div>
                      <div className="text-right font-mono">
                        <div className={n.closure_rate_pct === 0 ? 'text-rose-400 font-bold' : 'text-emerald-300'}>
                          {n.closure_rate_pct}% closed
                        </div>
                        <div className="text-slate-400">{n.median_res_hours ? `${n.median_res_hours}h med` : '—'}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-6">
                <h3 className="text-xl font-bold text-white mb-2">Identical Labels Split Across Agencies</h3>
                <p className="text-xs text-slate-400 mb-4">
                  Four complaint categories carry the exact same name across two different city agencies, creating divergent SLAs for the same resident issue:
                </p>
                <div className="space-y-3">
                  {insights.data_quality.multi_agency_splits.map((m) => (
                    <div key={m.complaint_type} className="p-3.5 rounded-xl bg-slate-950/75 border border-white/10">
                      <div className="font-semibold text-sm text-cyan-300 mb-2">{m.complaint_type}</div>
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        {m.agencies.map((a) => (
                          <div key={a.agency} className="p-2.5 rounded-lg bg-slate-900/90 border border-white/5 text-xs font-mono">
                            <div className="flex justify-between text-white font-bold">
                              <span>{a.agency}</span>
                              <span>{a.weighted_count.toLocaleString()} wt</span>
                            </div>
                            <div className="text-slate-400 mt-1">
                              {a.closure_rate_pct}% closed • {a.median_res_hours ?? '—'}h med
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
