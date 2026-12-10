import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  Cpu,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api } from '../api';
import { SectionHeader } from './AnimatedCounter';

const STATUS_FLOW = ['Open', 'Assigned', 'In Progress', 'Closed'];

export default function LiveDemoSection() {
  const [options, setOptions] = useState(null);
  const [form, setForm] = useState({
    complaint_type: 'Heat/Hot Water',
    borough: 'Bronx',
    channel: 'Mobile',
    descriptor: 'Entire Building',
    community_board: '05 Bronx',
    is_duplicate_cluster: false,
  });
  const [prediction, setPrediction] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pipelineStep, setPipelineStep] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    api.triageOptions().then((res) => {
      setOptions(res);
    }).catch(() => {});
    api.listTickets().then((res) => {
      setTickets(res.tickets || []);
    }).catch(() => {});
  }, []);

  const handleComplaintChange = (ct) => {
    const descList = options?.descriptors_by_complaint?.[ct] || [];
    setForm((f) => ({
      ...f,
      complaint_type: ct,
      descriptor: descList[0] || '',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setPipelineStep(1);

    try {
      // Animate triage steps smoothly while hitting real FastAPI backend
      const timer1 = setTimeout(() => setPipelineStep(2), 180);
      const timer2 = setTimeout(() => setPipelineStep(3), 360);
      const res = await api.runTriage({ ...form, save_to_queue: true });
      clearTimeout(timer1);
      clearTimeout(timer2);
      setPipelineStep(4);
      setPrediction(res.prediction);
      if (res.ticket) {
        setTickets((prev) => [res.ticket, ...prev]);
      }
    } catch (err) {
      setError(err.message || 'Backend request failed');
      setPipelineStep(0);
    } finally {
      setLoading(false);
    }
  };

  const advanceStatus = async (ticket) => {
    const idx = STATUS_FLOW.indexOf(ticket.status);
    const nextStatus = STATUS_FLOW[(idx + 1) % STATUS_FLOW.length];
    try {
      const res = await api.updateTicketStatus(ticket.id, nextStatus);
      setTickets((prev) => prev.map((t) => (t.id === ticket.id ? res.ticket : t)));
    } catch (err) {
      setError(err.message);
    }
  };

  const removeTicket = async (id) => {
    try {
      await api.deleteTicket(id);
      setTickets((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const descriptors = options?.descriptors_by_complaint?.[form.complaint_type] || [];

  return (
    <section id="demo" className="py-20 border-t border-white/5 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Interactive Backend Demo • FastAPI + Empirical SLA Engine"
          title="CivicLine Smart Triage & SLA Simulator"
          subtitle="Submit a simulated NYC 311 request to the live Python backend. It routes the ticket across 14 agencies, calculates stratified P25/Median/P75 SLAs from 229,172 historical rows, audits risk flags, and persists to the live queue."
          accent="violet"
        />

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Left: Triage Submission Form */}
          <form onSubmit={handleSubmit} className="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Bot className="w-5 h-5 text-violet-400" />
                Submit Service Request
              </h3>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-mono text-emerald-300">
                POST /api/demo/triage
              </span>
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1.5">Complaint Type</label>
              <select
                value={form.complaint_type}
                onChange={(e) => handleComplaintChange(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
              >
                {(options?.complaints || ['Heat/Hot Water', 'Illegal Parking', 'Noise - Residential', 'Elevator', 'Noise - Helicopter']).map((ct) => (
                  <option key={ct} value={ct}>
                    {ct}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1.5">Borough</label>
                <select
                  value={form.borough}
                  onChange={(e) => setForm({ ...form, borough: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
                >
                  {(options?.boroughs || ['Brooklyn', 'Queens', 'Manhattan', 'Bronx', 'Staten Island']).map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1.5">Channel</label>
                <select
                  value={form.channel}
                  onChange={(e) => setForm({ ...form, channel: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
                >
                  {(options?.channels || ['Online', 'Mobile', 'Phone', 'Unknown']).map((ch) => (
                    <option key={ch} value={ch}>
                      {ch}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1.5">Descriptor</label>
                <select
                  value={form.descriptor}
                  onChange={(e) => setForm({ ...form, descriptor: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
                >
                  {descriptors.length ? (
                    descriptors.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))
                  ) : (
                    <option value="General">General</option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1.5">Community Board</label>
                <select
                  value={form.community_board}
                  onChange={(e) => setForm({ ...form, community_board: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
                >
                  {(options?.community_boards || ['05 Bronx', '01 Brooklyn', '12 Manhattan', '01 Queens']).map((cb) => (
                    <option key={cb} value={cb}>
                      {cb}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Burst Toggle */}
            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-950/70 border border-white/10 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-white">Simulate Neighborhood Burst Cluster</div>
                <div className="text-[11px] text-slate-400">Triggers geo-temporal parent-incident deduplication</div>
              </div>
              <input
                type="checkbox"
                checked={form.is_duplicate_cluster}
                onChange={(e) => setForm({ ...form, is_duplicate_cluster: e.target.checked })}
                className="w-4 h-4 accent-violet-500"
              />
            </label>

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              <span className="text-[11px] font-mono text-slate-400 self-center mr-1">Try presets:</span>
              {[
                { label: 'NYPD Noise', ct: 'Noise - Residential', b: 'Brooklyn', ch: 'Mobile' },
                { label: 'Split Elevator', ct: 'Elevator', b: 'Manhattan', ch: 'Unknown' },
                { label: 'EDC Black Hole', ct: 'Noise - Helicopter', b: 'Manhattan', ch: 'Online' },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() =>
                    setForm((f) => ({ ...f, complaint_type: p.ct, borough: p.b, channel: p.ch }))
                  }
                  className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-[11px] font-mono text-violet-300 cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>

            {error && <div className="text-xs text-rose-400 font-mono">{error}</div>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-violet-500 to-cyan-500 hover:from-violet-400 hover:to-cyan-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-violet-500/25 transition-all cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {loading ? 'Running Backend Triage...' : 'Route & Predict SLA via Backend'}
            </button>
          </form>

          {/* Right: Prediction Result + Live Queue */}
          <div className="lg:col-span-7 space-y-6">
            {/* Prediction Card */}
            <div className="glass-panel rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Cpu className="w-4 h-4 text-cyan-400" />
                  Backend Triage Output
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-mono">
                  {['1. Taxonomy', '2. Route', '3. SLA', '4. Saved'].map((st, idx) => (
                    <span
                      key={st}
                      className={`px-2 py-0.5 rounded ${
                        pipelineStep > idx
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                          : 'bg-slate-900 text-slate-500'
                      }`}
                    >
                      {st}
                    </span>
                  ))}
                </div>
              </div>

              <AnimatePresence mode="wait">
                {prediction ? (
                  <motion.div
                    key={`${prediction.complaint_type}-${prediction.borough}-${prediction.channel}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4"
                  >
                    <div className="grid sm:grid-cols-3 gap-3">
                      <div className="p-3.5 rounded-xl bg-slate-950/80 border border-cyan-400/25">
                        <div className="text-[11px] font-mono text-slate-400">Routed Agency</div>
                        <div className="text-2xl font-bold text-cyan-300 font-display mt-0.5">
                          {prediction.routed_agency}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">{prediction.routed_agency_name}</div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-950/80 border border-emerald-400/25">
                        <div className="text-[11px] font-mono text-slate-400">Predicted Closure</div>
                        <div className="text-2xl font-bold text-emerald-300 font-display mt-0.5">
                          {prediction.predicted_closure_prob_pct}%
                        </div>
                        <div className="text-[11px] text-slate-400">{prediction.sla_tier}</div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-950/80 border border-violet-400/25">
                        <div className="text-[11px] font-mono text-slate-400">Median SLA (P25–P75)</div>
                        <div className="text-2xl font-bold text-violet-300 font-display mt-0.5">
                          {prediction.eta_median_hours !== null ? `${prediction.eta_median_hours}h` : 'Unbounded'}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {prediction.eta_p25_hours !== null
                            ? `${prediction.eta_p25_hours}h – ${prediction.eta_p75_hours}h`
                            : 'No closed history'}
                        </div>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950/60 border border-white/10 text-xs text-slate-300">
                      <strong className="text-cyan-300">Channel Telemetry:</strong> {prediction.channel_note}{' '}
                      <span className="text-slate-500 font-mono">
                        (Trained on {prediction.historical_weighted_volume.toLocaleString()} historical weighted requests)
                      </span>
                    </div>

                    {prediction.flags?.length > 0 && (
                      <div className="space-y-2">
                        {prediction.flags.map((f) => (
                          <div
                            key={f.code}
                            className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                              f.severity === 'critical'
                                ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                                : f.severity === 'warning'
                                ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                                : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-200'
                            }`}
                          >
                            {f.severity === 'critical' ? (
                              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                            ) : (
                              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                            )}
                            <div>
                              <div className="font-semibold">{f.title}</div>
                              <div className="text-slate-300/90 mt-0.5">{f.detail}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <div className="py-10 text-center text-sm text-slate-400">
                    <Sparkles className="w-7 h-7 text-violet-400 mx-auto mb-2 opacity-80" />
                    Submit a service request on the left to watch the Python backend route, score, and log it live.
                  </div>
                )}
              </AnimatePresence>
            </div>

            {/* Persisted Ticket Queue */}
            <div className="glass-panel rounded-2xl p-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-400" />
                  Live Persisted Triage Queue (`backend/demo_tickets.json`)
                </h3>
                <span className="text-xs font-mono text-slate-400">{tickets.length} tickets</span>
              </div>
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {tickets.map((t) => (
                  <motion.div
                    layout
                    key={t.id}
                    className="p-3 rounded-xl bg-slate-950/75 border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-cyan-300">{t.id}</span>
                        <span className="font-semibold text-white">{t.complaint_type}</span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 font-mono text-[10px] text-slate-300">
                          {t.routed_agency}
                        </span>
                      </div>
                      <div className="text-slate-400 mt-0.5 font-mono text-[11px]">
                        {t.borough} • {t.channel} • ETA: {t.eta_median_hours ?? '—'}h • Closure: {t.predicted_closure_prob_pct}%
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => advanceStatus(t)}
                        title="Click to cycle status via PATCH API"
                        className={`px-2.5 py-1 rounded-lg font-mono text-[11px] border cursor-pointer transition-all flex items-center gap-1 ${
                          t.status === 'Closed'
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                            : t.status === 'In Progress'
                            ? 'bg-amber-500/20 text-amber-300 border-amber-400/30'
                            : 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30'
                        }`}
                      >
                        {t.status === 'Closed' && <CheckCircle2 className="w-3 h-3" />}
                        {t.status}
                      </button>
                      <button
                        onClick={() => removeTicket(t.id)}
                        title="Delete ticket"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
