import { motion } from 'framer-motion';
import { BookOpen, CheckSquare, Code2, Rocket, Terminal } from 'lucide-react';
import { SectionHeader } from './AnimatedCounter';

const BUILD_STEPS = [
  {
    step: '01',
    title: 'Data Understanding & Weighted Cleaning',
    desc: 'Load dataverse_r2_oct2026.csv (229,172 rows) with pandas. Always apply Sample Weight = 4 for NYPD rows when estimating volume (347,156 true requests) or citywide median (6.24h weighted vs 44.43h unweighted).',
    code: 'python analyze_civicline.py',
  },
  {
    step: '02',
    title: 'FastAPI Analytics & Smart Triage Engine',
    desc: 'CivicLineEngine pre-computes stratified P25/Median/P75 SLAs, spatial clusters, Simpson’s Paradox tables, and burst storm detections into cache_analytics.json, while supporting live CSV filtering & ticket CRUD.',
    code: 'uvicorn backend.main:app --reload --port 8000',
  },
  {
    step: '03',
    title: 'Animated React + Framer Motion Showcase',
    desc: 'Built with Vite, React 18, Tailwind v4, Framer Motion spring transitions, and an HTML5 Canvas NYC geo-map. Build the production bundle so FastAPI serves both API and UI from one port.',
    code: 'cd frontend && npm run build',
  },
  {
    step: '04',
    title: '3-Slide Dataverse PPTX Mapping',
    desc: 'Slide 1 maps directly to Data Hygiene; Slide 2 maps to the 5 Hidden Insights (Speed vs Substance, Simpson’s Paradox, Backlog Black Holes, Heat Surge & Bursts, Split Taxonomy); Slide 3 maps to P0–P2 Recommendations.',
    code: 'TeamName_Dataverse_R2.pdf',
  },
];

export default function RecommendationsAndGuideSection({ recommendations }) {
  return (
    <>
      {/* Slide 3: Recommendations */}
      <section id="recommendations" className="py-20 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Slide 3 • Actionable Roadmap"
            title="Recommendations for CivicLine"
            subtitle="Every recommendation below links directly to an observed quantitative bottleneck in the October 2026 dataset."
            accent="emerald"
          />

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {(recommendations || []).map((rec, idx) => (
              <motion.div
                key={rec.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.06 }}
                className="glass-panel glass-panel-hover rounded-2xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="font-mono text-xs font-bold text-emerald-300">{rec.id}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[11px] font-mono text-emerald-300">
                      {rec.priority}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white leading-snug">{rec.title}</h3>
                  <div className="mt-3 text-xs text-slate-400 leading-relaxed">
                    <strong className="text-slate-200">Insight:</strong> {rec.linked_insight}
                  </div>
                  <div className="mt-2.5 text-xs text-slate-300 leading-relaxed">
                    <strong className="text-cyan-300">Action:</strong> {rec.action}
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-white/10 text-xs font-mono text-emerald-300 flex items-start gap-2">
                  <CheckSquare className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{rec.impact}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Step-by-Step Build & Deployment Guide */}
      <section id="guide" className="py-20 border-t border-white/5 bg-slate-950/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Step-by-Step Guide"
            title="How This Stack Was Built & How to Run It"
            subtitle="Follow this 4-stage blueprint to reproduce the analysis, customize the FastAPI endpoints, or deploy your showcase locally."
            accent="violet"
          />

          <div className="grid md:grid-cols-2 gap-6">
            {BUILD_STEPS.map((s, idx) => (
              <motion.div
                key={s.step}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.07 }}
                className="glass-panel rounded-2xl p-6"
              >
                <div className="flex items-center gap-3 mb-3">
                  <span className="w-8 h-8 rounded-lg bg-violet-500/20 border border-violet-400/30 flex items-center justify-center font-mono text-xs font-bold text-violet-300">
                    {s.step}
                  </span>
                  <h3 className="text-lg font-bold text-white">{s.title}</h3>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed mb-4">{s.desc}</p>
                <div className="px-3.5 py-2.5 rounded-xl bg-[#040711] border border-white/10 font-mono text-xs text-cyan-300 flex items-center gap-2">
                  <Terminal className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <code>{s.code}</code>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="mt-8 glass-panel rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-400/30">
                <Rocket className="w-5 h-5 text-cyan-300" />
              </div>
              <div>
                <div className="text-sm font-bold text-white flex items-center gap-2">
                  Single-Command Production Launch
                </div>
                <div className="text-xs text-slate-400">
                  Run <code className="text-cyan-300">uvicorn main:app --app-dir backend --port 8000</code> and open{' '}
                  <code className="text-cyan-300">http://127.0.0.1:8000</code>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
              <span className="flex items-center gap-1"><Code2 className="w-3.5 h-3.5 text-violet-400" /> FastAPI + Pandas</span>
              <span className="flex items-center gap-1"><BookOpen className="w-3.5 h-3.5 text-emerald-400" /> React + Framer Motion</span>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
