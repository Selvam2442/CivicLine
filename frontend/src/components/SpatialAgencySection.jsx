import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Building2, MapPin, SlidersHorizontal } from 'lucide-react';
import { SectionHeader } from './AnimatedCounter';

const BOROUGH_COLORS = {
  Brooklyn: '#22d3ee',
  Queens: '#a78bfa',
  Manhattan: '#34d399',
  Bronx: '#fbbf24',
  'Staten Island': '#f472b6',
  Unspecified: '#94a3b8',
};

function NycMapCanvas({ points, colorMode, activeBorough }) {
  const canvasRef = useRef(null);
  const [hovered, setHovered] = useState(null);
  const [pulsePhase, setPulsePhase] = useState(0);

  // NYC Geo bounds
  const minLat = 40.495;
  const maxLat = 40.915;
  const minLon = -74.258;
  const maxLon = -73.698;

  const filtered = activeBorough === 'ALL' ? points : points.filter((p) => p.borough === activeBorough);

  useEffect(() => {
    let raf;
    const tick = (t) => {
      setPulsePhase((t / 1000) % (Math.PI * 2));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    // Subtle radar rings
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.06)';
    ctx.lineWidth = 1;
    for (let r = 80; r < 400; r += 80) {
      ctx.beginPath();
      ctx.arc(w * 0.52, h * 0.48, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    const project = (lat, lon) => {
      const x = ((lon - minLon) / (maxLon - minLon)) * (w - 50) + 25;
      const y = h - (((lat - minLat) / (maxLat - minLat)) * (h - 50) + 25);
      return [x, y];
    };

    const maxWt = Math.max(...points.map((p) => p.weighted_count), 1);

    filtered.forEach((p, idx) => {
      const [x, y] = project(p.lat, p.lon);
      const rBase = 2.5 + Math.sqrt(p.weighted_count / maxWt) * 11;
      const pulse = 1 + 0.12 * Math.sin(pulsePhase * 2 + idx * 0.35);

      let color = BOROUGH_COLORS[p.borough] || '#22d3ee';
      if (colorMode === 'closure') {
        color = p.closure_rate_pct >= 93 ? '#10b981' : p.closure_rate_pct >= 88 ? '#f59e0b' : '#f43f5e';
      } else if (colorMode === 'speed') {
        const m = p.median_res_hours ?? 100;
        color = m <= 20 ? '#22d3ee' : m <= 55 ? '#a78bfa' : '#f43f5e';
      }

      // Glow
      ctx.beginPath();
      ctx.arc(x, y, rBase * pulse * 1.45, 0, Math.PI * 2);
      ctx.fillStyle = `${color}22`;
      ctx.fill();

      // Core dot
      ctx.beginPath();
      ctx.arc(x, y, rBase, 0, Math.PI * 2);
      ctx.fillStyle = `${color}cc`;
      ctx.fill();

      if (hovered && hovered.lat === p.lat && hovered.lon === p.lon) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    });
  }, [filtered, points, colorMode, pulsePhase, hovered]);

  const handleMouseMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const my = ((e.clientY - rect.top) / rect.height) * canvas.height;

    const project = (lat, lon) => [
      ((lon - minLon) / (maxLon - minLon)) * (canvas.width - 50) + 25,
      canvas.height - (((lat - minLat) / (maxLat - minLat)) * (canvas.height - 50) + 25),
    ];

    let best = null;
    let bestD = 18;
    for (const p of filtered) {
      const [px, py] = project(p.lat, p.lon);
      const d = Math.hypot(mx - px, my - py);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    setHovered(best);
  };

  return (
    <div className="relative w-full h-[380px] rounded-2xl bg-[#040711] border border-white/10 overflow-hidden">
      <canvas
        ref={canvasRef}
        width={680}
        height={440}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHovered(null)}
        className="w-full h-full object-contain cursor-crosshair"
      />
      {hovered && (
        <div className="absolute top-3 left-3 p-3 rounded-xl bg-slate-950/95 border border-cyan-400/30 text-xs font-mono shadow-2xl pointer-events-none">
          <div className="font-bold text-cyan-300">{hovered.borough} Cluster</div>
          <div className="text-slate-300 mt-1">Weighted Reqs: {hovered.weighted_count.toLocaleString()}</div>
          <div className="text-emerald-300">Closure Rate: {hovered.closure_rate_pct}%</div>
          <div className="text-amber-300">Median Res: {hovered.median_res_hours ?? '—'}h</div>
          <div className="text-slate-400">Top: {hovered.top_complaint}</div>
        </div>
      )}
      <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-slate-950/80 border border-white/10 text-[10px] font-mono text-slate-400">
        {filtered.length} NYC Spatial Clusters • Hover nodes to inspect
      </div>
    </div>
  );
}

export default function SpatialAgencySection({ mapPoints, boroughs, communityBoards, agencies }) {
  const [colorMode, setColorMode] = useState('borough');
  const [activeBorough, setActiveBorough] = useState('ALL');
  const [selectedAgency, setSelectedAgency] = useState(null);

  if (!boroughs || !agencies) return null;

  const inspected = selectedAgency || agencies[0];

  return (
    <section id="spatial" className="py-20 border-t border-white/5 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Geography & Agency Performance"
          title="Borough Equity & 14-Agency Telemetry"
          subtitle="Explore spatial hotspots across NYC's 5 boroughs, inspect slowest Community Boards (Bronx CB-02 at 86.4h, Brooklyn CB-16 at 81.1h), and benchmark all 14 agencies."
          accent="emerald"
        />

        {/* Map + Borough Equity Grid */}
        <div className="grid lg:grid-cols-12 gap-6 mb-10">
          <div className="lg:col-span-7 glass-panel rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-cyan-400" />
                <h3 className="text-lg font-bold text-white">Live NYC Spatial Demand Clusters</h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'borough', label: 'Borough' },
                  { id: 'closure', label: 'Closure %' },
                  { id: 'speed', label: 'Speed (h)' },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setColorMode(m.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono cursor-pointer transition-all ${
                      colorMode === m.id
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                        : 'bg-slate-900 text-slate-400 border border-white/10 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <NycMapCanvas points={mapPoints || []} colorMode={colorMode} activeBorough={activeBorough} />

            {/* Borough Filter Pills */}
            <div className="mt-4 flex flex-wrap gap-2">
              {['ALL', 'Brooklyn', 'Queens', 'Manhattan', 'Bronx', 'Staten Island'].map((b) => (
                <button
                  key={b}
                  onClick={() => setActiveBorough(b)}
                  className={`px-3 py-1 rounded-full text-xs font-mono transition-all cursor-pointer border ${
                    activeBorough === b
                      ? 'bg-white text-slate-950 border-white font-semibold'
                      : 'bg-slate-900/70 text-slate-300 border-white/10 hover:border-cyan-400/40'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          {/* Borough & Slowest CBs */}
          <div className="lg:col-span-5 glass-panel rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <h3 className="text-lg font-bold text-white mb-4">Borough Performance (Weighted)</h3>
              <div className="space-y-3">
                {boroughs
                  .filter((b) => b.borough !== 'Unspecified')
                  .map((b) => (
                    <div key={b.borough} className="p-3 rounded-xl bg-slate-950/70 border border-white/5">
                      <div className="flex justify-between items-center text-xs mb-1">
                        <span className="font-semibold text-white flex items-center gap-2">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: BOROUGH_COLORS[b.borough] }}
                          />
                          {b.borough}
                        </span>
                        <span className="font-mono text-slate-300">
                          {b.weighted_count.toLocaleString()} ({b.weighted_share_pct}%)
                        </span>
                      </div>
                      <div className="flex justify-between text-[11px] font-mono text-slate-400">
                        <span className="text-emerald-300">{b.closure_rate_pct}% closed</span>
                        <span className="text-amber-300">Med: {b.median_res_hours}h (Wtd: {b.weighted_median_res_hours}h)</span>
                        <span>Mobile: {b.channel_mix?.Mobile ?? 0}%</span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-white/10">
              <div className="text-xs font-mono uppercase text-rose-300 mb-2">
                Slowest Community Boards (Min 1,000 Reqs)
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                {(communityBoards || [])
                  .filter((c) => c.weighted_count >= 1000)
                  .sort((a, b) => (b.median_res_hours || 0) - (a.median_res_hours || 0))
                  .slice(0, 4)
                  .map((cb) => (
                    <div key={cb.community_board} className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20">
                      <div className="text-white font-semibold truncate">{cb.community_board}</div>
                      <div className="text-rose-300">{cb.median_res_hours}h med • {cb.closure_rate_pct}%</div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>

        {/* 14-Agency Leaderboard + Inspector */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 glass-panel rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-400" />
                All 14 City Agencies (Click Row to Inspect)
              </h3>
              <span className="text-xs font-mono text-slate-400">Sorted by Weighted Volume</span>
            </div>
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {agencies.map((ag) => {
                const isSel = inspected?.agency === ag.agency;
                return (
                  <button
                    key={ag.agency}
                    onClick={() => setSelectedAgency(ag)}
                    className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      isSel
                        ? 'bg-cyan-500/15 border-cyan-400/50'
                        : 'bg-slate-950/60 border-white/5 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <div className="font-mono font-bold text-white">
                        {ag.agency}{' '}
                        <span className="font-sans font-normal text-slate-400">— {ag.full_name}</span>
                      </div>
                      <span className="font-mono text-cyan-300 shrink-0 ml-2">
                        {ag.weighted_count.toLocaleString()} ({ag.weighted_share_pct}%)
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-4 text-[11px] font-mono">
                      <span className={ag.closure_rate_pct >= 85 ? 'text-emerald-300' : 'text-rose-400'}>
                        Closure: {ag.closure_rate_pct}%
                      </span>
                      <span className="text-slate-300">Med: {ag.median_res_hours ?? '—'}h</span>
                      <span className="text-slate-400">P90: {ag.p90_res_hours ?? '—'}h</span>
                      {ag.zero_hour_pct > 0 && (
                        <span className="text-amber-300">0h: {ag.zero_hour_pct}%</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 glass-panel rounded-2xl p-6">
            <div className="flex items-center gap-2 text-xs font-mono uppercase text-cyan-300 mb-2">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Agency Deep-Dive Telemetry
            </div>
            <h3 className="text-2xl font-bold text-white">{inspected.agency}</h3>
            <p className="text-xs text-slate-400 mb-5">{inspected.full_name}</p>

            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="p-3 rounded-xl bg-slate-950/80 border border-white/5">
                <div className="text-[11px] text-slate-400">Weighted Volume</div>
                <div className="text-lg font-mono font-bold text-white">{inspected.weighted_count.toLocaleString()}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/80 border border-white/5">
                <div className="text-[11px] text-slate-400">Closure Rate</div>
                <div className="text-lg font-mono font-bold text-emerald-300">{inspected.closure_rate_pct}%</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/80 border border-white/5">
                <div className="text-[11px] text-slate-400">Median / Mean</div>
                <div className="text-base font-mono font-bold text-cyan-300">
                  {inspected.median_res_hours ?? '—'}h / {inspected.mean_res_hours ?? '—'}h
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/80 border border-white/5">
                <div className="text-[11px] text-slate-400">Zero-Hour Closures</div>
                <div className="text-lg font-mono font-bold text-rose-300">{inspected.zero_hour_pct ?? 0}%</div>
              </div>
            </div>

            <div className="mb-4">
              <div className="text-xs font-mono text-slate-400 mb-2">Top Complaint Categories</div>
              <div className="space-y-1.5">
                {(inspected.top_complaints || []).map((c) => (
                  <div key={c.name} className="flex justify-between text-xs px-2.5 py-1.5 rounded-lg bg-slate-950/60">
                    <span className="text-slate-200">{c.name}</span>
                    <span className="font-mono text-cyan-300">{c.weighted_count.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-mono text-slate-400 mb-1.5">Most Common Resolution Note</div>
              <div className="p-3 rounded-xl bg-slate-950/75 border border-white/5 text-xs text-slate-300 italic">
                "{inspected.top_summaries?.[0]?.summary || 'No resolution summary recorded.'}"
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
