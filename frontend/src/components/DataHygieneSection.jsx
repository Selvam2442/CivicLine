import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Database, FileWarning, GitMerge, Sparkles } from 'lucide-react';
import { SectionHeader } from './AnimatedCounter';

export default function DataHygieneSection({ dataQuality, overview }) {
  const [normalizedView, setNormalizedView] = useState(false);

  if (!dataQuality) return null;

  return (
    <section id="hygiene" className="py-20 border-t border-white/5 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Slide 1 • Data Understanding & Hygiene"
          title="Cleaning Real-World NYC 311 Chaos"
          subtitle="Before extracting insights, we audited all 229,172 records for missingness, NYPD sampling weights, zero-hour closures, and overlapping taxonomy labels."
          accent="amber"
        />

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Card 1: Missing Values Audit */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="glass-panel rounded-2xl p-6"
          >
            <div className="flex items-center gap-2.5 mb-4">
              <Database className="w-5 h-5 text-amber-400" />
              <h3 className="text-lg font-bold text-white">Missingness Profile</h3>
            </div>
            <p className="text-xs text-slate-400 mb-5 leading-relaxed">
              Structural missingness (`Closed Date` & `Resolution Hours` = 12.59%) corresponds 100% to the 28,863 non-closed tickets. Textual/geo gaps remain concentrated in specific categories.
            </p>

            <div className="space-y-3.5">
              {dataQuality.missing_columns.map((item) => (
                <div key={item.column}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-mono text-slate-200">{item.column}</span>
                    <span className="font-mono text-amber-300">
                      {item.missing_count.toLocaleString()} ({item.missing_pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-950 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${Math.max(item.missing_pct * 5.5, 4)}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.7 }}
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-400"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 p-3 rounded-xl bg-slate-950/70 border border-white/5 text-xs text-slate-300">
              <strong className="text-emerald-400">Assumption:</strong> Retained `Unspecified` / missing location & descriptor rows as `"Missing"` rather than dropping, preserving true volume denominators.
            </div>
          </motion.div>

          {/* Card 2: Zero-Hour & Contradictory Closures */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.08 }}
            className="glass-panel rounded-2xl p-6"
          >
            <div className="flex items-center gap-2.5 mb-4">
              <FileWarning className="w-5 h-5 text-rose-400" />
              <h3 className="text-lg font-bold text-white">Zero-Hour & Status Quirks</h3>
            </div>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              <strong className="text-rose-300">{overview?.zero_hour_closures?.toLocaleString()}</strong> closed requests record{' '}
              <code className="text-rose-300">0.00h</code> resolution time. Audit of `Resolution Summary` reveals administrative auto-closures rather than field fixes:
            </p>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
                <div className="flex justify-between font-semibold text-rose-200">
                  <span>DOB (11.13% of closures = 0.00h)</span>
                  <span className="font-mono">748 rows</span>
                </div>
                <p className="mt-1 text-slate-300/80">
                  Batch-logged via `Unknown` channel (`General Construction/Plumbing`, `Real Time Enforcement`) with "no further action necessary".
                </p>
              </div>

              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <div className="flex justify-between font-semibold text-amber-200">
                  <span>DOT & DEP Duplicate Auto-Close</span>
                  <span className="font-mono">791 rows</span>
                </div>
                <p className="mt-1 text-slate-300/80">
                  Instant closure upon duplicate detection ("previously filed complaint") or status-portal handoff.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-violet-500/10 border border-violet-500/20">
                <div className="flex justify-between font-semibold text-violet-200">
                  <span>HPD Status vs. Summary Paradox</span>
                  <span className="font-mono">154 rows</span>
                </div>
                <p className="mt-1 text-slate-300/80">
                  `Status = Closed` at `0.00h`, yet `Resolution Summary` states: <em>"The following complaint conditions are still open."</em>
                </p>
              </div>
            </div>
          </motion.div>

          {/* Card 3: Interactive Overlapping Taxonomy Collapser */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.16 }}
            className="glass-panel rounded-2xl p-6 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2.5">
                  <GitMerge className="w-5 h-5 text-cyan-400" />
                  <h3 className="text-lg font-bold text-white">Overlapping Taxonomy</h3>
                </div>
                <button
                  onClick={() => setNormalizedView((v) => !v)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono border transition-all cursor-pointer flex items-center gap-1.5 ${
                    normalizedView
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                      : 'bg-slate-800 text-slate-300 border-white/10 hover:border-cyan-400/40'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  {normalizedView ? 'Normalized' : 'Normalize'}
                </button>
              </div>

              <p className="text-xs text-slate-400 mb-4">
                {overview?.unique_location_types} Location Types and {overview?.unique_complaint_types} Complaint Types fragment identical issues. Click <strong className="text-cyan-300">Normalize</strong> to collapse duplicates.
              </p>

              <AnimatePresence mode="wait">
                {!normalizedView ? (
                  <motion.div
                    key="raw-tax"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="space-y-3"
                  >
                    {dataQuality.overlapping_locations.slice(0, 2).map((grp) => (
                      <div key={grp.group} className="p-3 rounded-xl bg-slate-950/70 border border-white/5">
                        <div className="text-xs font-semibold text-slate-200 mb-2">{grp.group} (Fragmented)</div>
                        <div className="flex flex-wrap gap-1.5">
                          {grp.variants.map((v) => (
                            <span
                              key={v.label}
                              className="px-2 py-0.5 rounded-md bg-slate-800/90 border border-white/10 text-[11px] font-mono text-slate-300"
                            >
                              {v.label}: {v.count.toLocaleString()}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </motion.div>
                ) : (
                  <motion.div
                    key="clean-tax"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="space-y-3"
                  >
                    <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-400/30">
                      <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                        <CheckCircle2 className="w-4 h-4" />
                        Canonical Street / Public Way
                      </div>
                      <div className="mt-1 font-mono text-lg font-bold text-white">81,869 unified rows</div>
                      <div className="text-[11px] text-slate-400">Merged 5 near-duplicate location tags</div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-400/30">
                      <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                        <CheckCircle2 className="w-4 h-4" />
                        Canonical Residential Dwelling
                      </div>
                      <div className="mt-1 font-mono text-lg font-bold text-white">97,439 unified rows</div>
                      <div className="text-[11px] text-slate-400">Merged 6 residential building variants</div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 text-xs text-slate-400">
              <strong className="text-cyan-300">Split Routing:</strong> `Elevator` (DOB/HPD), `Plumbing` (HPD/DOB), `Graffiti` (DSNY/NYPD), & `Highway Condition` (DOT/DSNY) share identical labels across agencies.
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
