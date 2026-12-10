import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';

export function AnimatedCounter({ value, decimals = 0, suffix = '', prefix = '', duration = 1100 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView || value === null || value === undefined) return;
    let start = null;
    let raf;
    const from = 0;
    const to = Number(value);

    const step = (ts) => {
      if (!start) start = ts;
      const elapsed = ts - start;
      const t = Math.min(elapsed / duration, 1);
      // easeOutExpo
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      setDisplay(from + (to - from) * eased);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, duration]);

  if (value === null || value === undefined) return <span>—</span>;

  const formatted = display.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

export function SectionHeader({ eyebrow, title, subtitle, accent = 'cyan' }) {
  const accentMap = {
    cyan: 'text-cyan-400 border-cyan-400/30 bg-cyan-500/10',
    amber: 'text-amber-400 border-amber-400/30 bg-amber-500/10',
    emerald: 'text-emerald-400 border-emerald-400/30 bg-emerald-500/10',
    violet: 'text-violet-400 border-violet-400/30 bg-violet-500/10',
    rose: 'text-rose-400 border-rose-400/30 bg-rose-500/10',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.5 }}
      className="mb-10"
    >
      <div
        className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono uppercase tracking-wider border mb-3 ${accentMap[accent]}`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
        {eyebrow}
      </div>
      <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">{title}</h2>
      {subtitle && <p className="mt-2.5 text-slate-400 max-w-3xl text-base leading-relaxed">{subtitle}</p>}
    </motion.div>
  );
}
