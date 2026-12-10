import { useEffect, useState } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { Activity, Radar, Radio } from 'lucide-react';
import { api } from './api';
import HeroSection from './components/HeroSection';
import DataHygieneSection from './components/DataHygieneSection';
import InsightsShowcase from './components/InsightsShowcase';
import SpatialAgencySection from './components/SpatialAgencySection';
import LiveDemoSection from './components/LiveDemoSection';
import DatasetExplorerSection from './components/DatasetExplorerSection';
import RecommendationsAndGuideSection from './components/RecommendationsAndGuideSection';

const NAV_LINKS = [
  { href: '#overview', label: 'Overview' },
  { href: '#hygiene', label: 'Data Hygiene' },
  { href: '#insights', label: 'Insights' },
  { href: '#spatial', label: 'NYC Map & Agencies' },
  { href: '#demo', label: 'Live Demo' },
  { href: '#explorer', label: 'Explorer' },
  { href: '#recommendations', label: 'Roadmap & Guide' },
];

export default function App() {
  const [weightedMode, setWeightedMode] = useState(true);
  const [slowBoot, setSlowBoot] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [state, setState] = useState({
    loading: true,
    error: null,
    overview: null,
    dataQuality: null,
    insights: null,
    agencies: null,
    boroughs: null,
    communityBoards: null,
    channels: null,
    timeseries: null,
    mapPoints: null,
    recommendations: null,
  });

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 24, restDelta: 0.001 });

  useEffect(() => {
    setSlowBoot(false);
    const slowTimer = setTimeout(() => setSlowBoot(true), 4000);
    setState((s) => ({ ...s, loading: true, error: null }));

    Promise.all([
      api.overview(),
      api.insights(),
      api.agencies(),
      api.boroughs(),
      api.channels(),
      api.timeseries(),
      api.mapPoints(),
      api.recommendations(),
    ])
      .then(([ov, ins, ag, bo, ch, ts, mp, rec]) => {
        clearTimeout(slowTimer);
        setState({
          loading: false,
          error: null,
          overview: ov.overview,
          dataQuality: ov.data_quality,
          insights: ins,
          agencies: ag.agencies,
          boroughs: bo.boroughs,
          communityBoards: bo.community_boards,
          channels: ch,
          timeseries: ts,
          mapPoints: mp.points,
          recommendations: rec.recommendations,
        });
      })
      .catch((err) => {
        clearTimeout(slowTimer);
        setState((s) => ({ ...s, loading: false, error: err.message }));
      });

    return () => clearTimeout(slowTimer);
  }, [retryKey]);

  if (state.loading) {
    return (
      <div className="min-h-screen bg-[#060913] flex flex-col items-center justify-center text-center px-6 civic-grid-bg">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
          className="w-12 h-12 rounded-2xl border-2 border-cyan-400/30 border-t-cyan-400 flex items-center justify-center mb-4"
        >
          <Radar className="w-6 h-6 text-cyan-400" />
        </motion.div>
        <div className="font-display text-xl font-bold text-white">Booting CivicLine Telemetry</div>
        <p className="text-xs font-mono text-slate-400 mt-1">
          Connecting to FastAPI backend & 229,172 NYC 311 records...
        </p>
        {slowBoot && (
          <p className="text-xs font-mono text-amber-300 mt-3 max-w-md">
            Waking Render free-tier instance (~20–40s on cold start). Hang tight!
          </p>
        )}
      </div>
    );
  }

  if (state.error) {
    return (
      <div className="min-h-screen bg-[#060913] flex items-center justify-center px-6">
        <div className="glass-panel rounded-2xl p-8 max-w-lg text-center">
          <Activity className="w-10 h-10 text-rose-400 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-white">Backend Connection Needed</h2>
          <p className="text-sm text-slate-400 mt-2">{state.error}</p>
          <button
            onClick={() => setRetryKey((k) => k + 1)}
            className="mt-4 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs font-mono cursor-pointer transition-all"
          >
            Retry Connection
          </button>
          <pre className="mt-4 p-3 rounded-xl bg-slate-950 text-xs font-mono text-cyan-300 text-left overflow-x-auto">
            uvicorn main:app --app-dir backend --port 8000
          </pre>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#060913] civic-grid-bg text-slate-100">
      {/* Top Scroll Progress Line */}
      <motion.div
        style={{ scaleX }}
        className="fixed top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-cyan-400 via-violet-400 to-emerald-400 origin-left z-50"
      />

      {/* Sticky Glass Navbar */}
      <header className="fixed top-0 inset-x-0 z-40 bg-[#060913]/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <a href="#overview" className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-violet-500 flex items-center justify-center text-slate-950 font-bold font-display">
              CL
            </div>
            <div>
              <div className="font-display font-bold text-sm text-white leading-none">CivicLine</div>
              <div className="text-[10px] font-mono text-cyan-400">311 ANALYTICS</div>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-5 text-xs font-medium text-slate-300">
            {NAV_LINKS.map((l) => (
              <a key={l.href} href={l.href} className="hover:text-cyan-300 transition-colors">
                {l.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/25 text-[11px] font-mono text-emerald-300 shrink-0">
            <Radio className="w-3 h-3 animate-pulse" />
            <span>API LIVE • 347k WT</span>
          </div>
        </div>
      </header>

      <main>
        <HeroSection
          overview={state.overview}
          agencies={state.agencies}
          weightedMode={weightedMode}
          setWeightedMode={setWeightedMode}
        />
        <DataHygieneSection dataQuality={state.dataQuality} overview={state.overview} />
        <InsightsShowcase
          insights={state.insights}
          channels={state.channels}
          agencies={state.agencies}
          timeseries={state.timeseries}
        />
        <SpatialAgencySection
          mapPoints={state.mapPoints}
          boroughs={state.boroughs}
          communityBoards={state.communityBoards}
          agencies={state.agencies}
        />
        <LiveDemoSection />
        <DatasetExplorerSection agencies={state.agencies} />
        <RecommendationsAndGuideSection recommendations={state.recommendations} />
      </main>

      <footer className="border-t border-white/10 py-8 text-center text-xs font-mono text-slate-500">
        CivicLine Case Study Showcase • Dataverse Round 2 • 229,172 Records (347,156 Sample-Weighted) • FastAPI + React + Framer Motion
      </footer>
    </div>
  );
}
