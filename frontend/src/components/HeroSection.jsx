import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  Layers,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AnimatedCounter } from './AnimatedCounter';

export default function HeroSection({ overview, agencies, weightedMode, setWeightedMode }) {
  if (!overview) return null;

  const topAgencies = (agencies || []).slice(0, 6);
  const totalRaw = overview.raw_requests || 229172;
  const totalWt = overview.weighted_requests || 347156;

  return (
    <section id="overview" className="relative pt-28 pb-20 overflow-hidden">
      {/* Animated Ambient Orbs */}
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.22, 0.35, 0.22] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-24 -left-24 w-[520px] h-[520px] rounded-full bg-cyan-500/20 blur-[120px]"
      />
      <motion.div
        animate={{ scale: [1.1, 1, 1.1], opacity: [0.16, 0.28, 0.16] }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute top-20 right-0 w-[460px] h-[460px] rounded-full bg-violet-500/20 blur-[120px]"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="inline-flex flex-wrap items-center gap-2.5 px-3.5 py-1.5 rounded-full glass-panel text-xs font-mono text-cyan-300 mb-6"
        >
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>DATAVERSE ROUND 2 • CIVICLINE NYC 311 CASE STUDY</span>
          <span className="text-slate-500">|</span>
          <span className="text-emerald-400">OCT 1 – OCT 31, 2026 (AS OF DEC 3)</span>
        </motion.div>

        <div className="grid lg:grid-cols-12 gap-10 items-center">
          {/* Left Hero Narrative */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7"
          >
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.08]">
              Unmasking{' '}
              <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-violet-400 bg-clip-text text-transparent">
                347,156
              </span>{' '}
              City Service Signals
            </h1>
            <p className="mt-5 text-lg text-slate-300/90 leading-relaxed max-w-2xl">
              An interactive forensic analysis and live backend triage showcase of{' '}
              <span className="text-white font-semibold">229,172</span> NYC 311 requests across{' '}
              <span className="text-cyan-300 font-semibold">14 city agencies</span>,{' '}
              <span className="text-cyan-300 font-semibold">59+ community boards</span>, and{' '}
              <span className="text-cyan-300 font-semibold">170 complaint categories</span>.
            </p>

            {/* Interactive CTA & Mode Switch */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#demo"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-600 hover:from-cyan-400 hover:to-sky-500 text-slate-950 font-semibold shadow-lg shadow-cyan-500/25 transition-all hover:-translate-y-0.5"
              >
                Launch Live Backend Demo
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="#insights"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl glass-panel hover:border-cyan-400/40 text-slate-200 font-medium transition-all hover:-translate-y-0.5"
              >
                Explore 5 Unique Insights
              </a>
            </div>
          </motion.div>

          {/* Right: Interactive NYPD 4x Weighting Illusion Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="lg:col-span-5"
          >
            <div className="glass-panel rounded-2xl p-6 relative overflow-hidden">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-mono uppercase tracking-wider text-amber-300">
                    The NYPD 4x Sample Weight Illusion
                  </span>
                </div>
                <div className="inline-flex rounded-lg bg-slate-950/80 p-1 border border-white/10">
                  <button
                    onClick={() => setWeightedMode(false)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono transition-all cursor-pointer ${
                      !weightedMode ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Raw (229k)
                  </button>
                  <button
                    onClick={() => setWeightedMode(true)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono transition-all cursor-pointer ${
                      weightedMode ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/30' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Weighted (347k)
                  </button>
                </div>
              </div>

              <p className="text-xs text-slate-400 mb-4 leading-relaxed">
                NYPD rows represent a <strong className="text-slate-200">25% random sample</strong> (Sample Weight = 4).
                Toggle above to watch true citywide demand & median speed shift in real time.
              </p>

              <div className="space-y-3">
                {topAgencies.map((ag) => {
                  const share = weightedMode
                    ? ag.weighted_share_pct
                    : Number(((ag.raw_count / totalRaw) * 100).toFixed(1));
                  const isNypd = ag.agency === 'NYPD';
                  return (
                    <div key={ag.agency}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className={`font-mono font-semibold ${isNypd ? 'text-cyan-300' : 'text-slate-300'}`}>
                          {ag.agency}{' '}
                          <span className="text-slate-500 font-normal">
                            ({(weightedMode ? ag.weighted_count : ag.raw_count).toLocaleString()})
                          </span>
                        </span>
                        <span className="font-mono text-slate-300">{share}%</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-950/90 overflow-hidden border border-white/5">
                        <motion.div
                          initial={false}
                          animate={{ width: `${Math.min(share * 1.9, 100)}%` }}
                          transition={{ type: 'spring', stiffness: 120, damping: 18 }}
                          className={`h-full rounded-full ${
                            isNypd
                              ? 'bg-gradient-to-r from-cyan-400 to-sky-500'
                              : ag.agency === 'HPD'
                              ? 'bg-gradient-to-r from-violet-400 to-fuchsia-500'
                              : 'bg-slate-600'
                          }`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between text-xs">
                <span className="text-slate-400">Citywide Median Resolution:</span>
                <motion.span
                  key={weightedMode ? 'wt' : 'raw'}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`font-mono font-bold text-sm ${
                    weightedMode ? 'text-cyan-300' : 'text-rose-300'
                  }`}
                >
                  {weightedMode
                    ? `${overview.weighted_median_res_hours} hrs (True)`
                    : `${overview.unweighted_median_res_hours} hrs (7.1x skewed!)`}
                </motion.span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* 4 Hero KPI Cards */}
        <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.05 }}
            className="glass-panel glass-panel-hover rounded-2xl p-5"
          >
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono uppercase">
              <span>{weightedMode ? 'True City Volume' : 'Raw Dataset Rows'}</span>
              <Layers className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="mt-3 text-3xl font-bold text-white font-display">
              <AnimatedCounter value={weightedMode ? totalWt : totalRaw} />
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              {weightedMode
                ? `From ${totalRaw.toLocaleString()} rows (NYPD 4x weighted)`
                : `NYPD undercounted by 117,984 requests`}
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="glass-panel glass-panel-hover rounded-2xl p-5"
          >
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono uppercase">
              <span>Closure Rate</span>
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="mt-3 text-3xl font-bold text-emerald-300 font-display">
              <AnimatedCounter
                value={weightedMode ? overview.weighted_closure_rate_pct : overview.unweighted_closure_rate_pct}
                decimals={2}
                suffix="%"
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              318,287 weighted closed; 28,869 remain open/in-progress
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.15 }}
            className="glass-panel glass-panel-hover rounded-2xl p-5"
          >
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono uppercase">
              <span>Median Resolution</span>
              <Clock className="w-4 h-4 text-violet-400" />
            </div>
            <div className="mt-3 text-3xl font-bold text-violet-300 font-display">
              <AnimatedCounter
                value={weightedMode ? overview.weighted_median_res_hours : overview.unweighted_median_res_hours}
                decimals={2}
                suffix="h"
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              Mean: {weightedMode ? overview.weighted_mean_res_hours : overview.unweighted_mean_res_hours}h • P90: {overview.p90_res_hours}h
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="glass-panel glass-panel-hover rounded-2xl p-5"
          >
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono uppercase">
              <span>Zero-Hour Anomalies</span>
              <AlertTriangle className="w-4 h-4 text-rose-400" />
            </div>
            <div className="mt-3 text-3xl font-bold text-rose-300 font-display">
              <AnimatedCounter value={overview.zero_hour_closures} />
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              Closed in 0.00h (DOB 11.1%, DOT 3.3%); {overview.lt_3min_closures.toLocaleString()} under 3 min
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
