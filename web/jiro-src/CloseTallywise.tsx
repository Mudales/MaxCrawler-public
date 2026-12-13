

"use client";

/**
 * Tallywise — Close section (bold green)
 * "Watch a month-end close run itself." A full-bleed green band with sparkles. Inside, a close
 * console: press "Run the close" and seven close tasks progress one after another with the agent
 * doing each, a big percentage climbs, and the clock stops at "October closed in 2d 6h".
 * Press again to reset. It starts on its own the first time it scrolls into view.
 *
 * Self-contained section: drop this one file into any React page.
 * Needs: React 18+, Tailwind CSS, framer-motion, @hugeicons/react, @hugeicons/core-free-icons.
 * Fonts load from Google Fonts automatically.
 * Colours, fonts and every helper it uses live inside this file — no shared imports.
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, useInView, useReducedMotion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { PlayIcon, ReloadIcon, Tick02Icon, Loading03Icon, BankIcon, File02Icon, AnalyticsUpIcon, TimeScheduleIcon, UserGroupIcon, ChartHistogramIcon, PresentationBarChart01Icon } from "@hugeicons/core-free-icons";

/* ---------- Icons: HugeIcons (free stroke-rounded set), kept at 16px or larger so they stay readable ---------- */
type IconProps = { size?: number; strokeWidth?: number; color?: string; fill?: string; stroke?: string; className?: string; style?: React.CSSProperties };
const hugeIcon = (icon: typeof PlayIcon) =>
  function Icon({ size = 24, strokeWidth = 1.8, color, fill, stroke, ...rest }: IconProps) {
    const solid = !!fill && fill !== "none";
    return <HugeiconsIcon icon={icon} size={Math.max(size, 16)} strokeWidth={strokeWidth} color={color ?? (solid ? fill : "currentColor")} {...(fill ? { fill } : {})} {...rest} />;
  };
const Play = hugeIcon(PlayIcon);
const RotateCcw = hugeIcon(ReloadIcon);
const Check = hugeIcon(Tick02Icon);
const Loader2 = hugeIcon(Loading03Icon);
const Landmark = hugeIcon(BankIcon);
const FileText = hugeIcon(File02Icon);
const TrendingUp = hugeIcon(AnalyticsUpIcon);
const CalendarClock = hugeIcon(TimeScheduleIcon);
const Users = hugeIcon(UserGroupIcon);
const BarChart3 = hugeIcon(ChartHistogramIcon);
const Presentation = hugeIcon(PresentationBarChart01Icon);

const C = {
  ink: "#09150E",
  body: "#46574F",
  muted: "#7F8D86",
  line: "rgba(8,20,15,0.08)",
  green: "#08A35B",
  greenDeep: "#04663B",
  forest: "#05291B",
  lime: "#C9F35B",
  mint: "#E4F6ED",
  paper: "#F4F7F3",
};
const SANS = "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif";
const MONO = "'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace";
const EASE = [0.22, 1, 0.36, 1] as const;
const CDN = "https://cdn.jiro.build/AI%20Agent%20Hub/Tallywise/";


function Fonts() {
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet" />
    </>
  );
}

const TASKS = [
  { icon: Landmark, name: "Bank & card reconciliations", agent: "Reconciler", detail: "4,812 lines matched", day: "Day 1" },
  { icon: FileText, name: "Supplier bills & AP accruals", agent: "Invoice Reader", detail: "126 bills, $212k accrued", day: "Day 1" },
  { icon: TrendingUp, name: "Revenue recognition", agent: "Close Assistant", detail: "Stripe + Shopify, 3 entities", day: "Day 1" },
  { icon: CalendarClock, name: "Prepaids & depreciation", agent: "Close Assistant", detail: "18 schedules rolled", day: "Day 2" },
  { icon: Users, name: "Payroll journal", agent: "Close Assistant", detail: "Posted from Gusto", day: "Day 2" },
  { icon: BarChart3, name: "Variance review", agent: "Analyst", detail: "7 swings explained", day: "Day 2" },
  { icon: Presentation, name: "Board pack & sign-off", agent: "You", detail: "Waiting for Hannah", day: "Day 3", human: true },
];
const STEP = 900;

export default function CloseTallywise() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: "-160px" });
  const reduce = useReducedMotion();
  const [done, setDone] = useState(reduce ? TASKS.length : 0);
  const [running, setRunning] = useState(false);
  const started = useRef(false);

  const start = () => {
    if (reduce) return setDone(TASKS.length);
    if (done >= TASKS.length) setDone(0);
    setRunning(true);
  };

  useEffect(() => {
    if (seen && !started.current && !reduce) {
      started.current = true;
      setRunning(true);
    }
  }, [seen, reduce]);

  useEffect(() => {
    if (!running) return;
    if (done >= TASKS.length) {
      setRunning(false);
      return;
    }
    const t = setTimeout(() => setDone((d) => d + 1), STEP);
    return () => clearTimeout(t);
  }, [running, done]);

  const pct = Math.round((done / TASKS.length) * 100);
  const finished = done >= TASKS.length;
  const sparks = useMemo(() => {
    let s = 5;
    const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    return Array.from({ length: 60 }, () => ({ x: r() * 100, y: r() * 100, d: 2 + r() * 3, delay: r() * 3, z: r() < 0.8 ? 2 : 3 }));
  }, []);

  return (
    <section className="relative overflow-clip text-white" style={{ background: `linear-gradient(180deg, ${C.green} 0%, #079553 55%, ${C.greenDeep} 100%)`, fontFamily: SANS, overflowAnchor: "none" }}>
      <Fonts />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {sparks.map((p, i) => (
          <motion.span
            key={i}
            className="absolute rounded-full bg-white"
            style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.z, height: p.z }}
            animate={reduce ? undefined : { opacity: [0.1, 0.9, 0.1] }}
            transition={{ duration: p.d, repeat: Infinity, delay: p.delay }}
          />
        ))}
        <div className="absolute -bottom-40 left-1/2 h-[420px] w-[120%] -translate-x-1/2 rounded-[50%]" style={{ background: "radial-gradient(closest-side, rgba(201,242,91,0.45), rgba(201,242,91,0))" }} />
      </div>

      <div ref={ref} className="relative mx-auto max-w-[1100px] px-5 py-24 md:px-8 md:py-32">
        <div className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[13px] font-semibold" style={{ color: C.ink }}>
            <span className="h-2 w-2 rounded-full" style={{ background: C.green }} />
            Live demo
          </span>
          <h2 className="mx-auto mt-5 max-w-[680px] text-[36px] font-extrabold leading-[1.06] tracking-[-0.04em] md:text-[54px] [text-wrap:balance]">
            {"Watch a month-end close run itself".split(" ").map((w, i) => (
              <span key={i} className="inline-block overflow-hidden whitespace-pre pb-[0.22em] mb-[-0.14em] align-bottom">
                <motion.span
                  className="inline-block"
                  initial={reduce ? false : { y: "110%", rotate: 7 }}
                  animate={seen ? { y: "0%", rotate: 0 } : undefined}
                  transition={{ duration: 0.85, ease: EASE, delay: i * 0.06 }}
                >
                  {w}
                </motion.span>{" "}
              </span>
            ))}
          </h2>
          <p className="mx-auto mt-4 max-w-[480px] text-[17px] leading-[1.6] text-white/85">Agents do the prep in order. A person signs off at the end, always.</p>
        </div>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 60 }}
          animate={seen ? { opacity: 1, y: 0 } : undefined}
          transition={{ duration: 1, ease: EASE, delay: 0.2 }}
          className="mx-auto mt-14 max-w-[980px] rounded-[26px] p-2"
          style={{ background: "rgba(255,255,255,0.18)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.35), 0 50px 90px -40px rgba(4,41,26,0.7)" }}
        >
          <div className="grid overflow-hidden rounded-[20px] bg-white md:grid-cols-[300px_1fr]" style={{ color: C.ink }}>
            {/* summary */}
            <div className="relative flex flex-col justify-between gap-6 p-6 md:p-7" style={{ background: C.forest, color: "#fff" }}>
              <div>
                <p className="text-[12px] tracking-[0.14em] text-white/60" style={{ fontFamily: MONO }}>
                  OCTOBER 2026 · 3 ENTITIES
                </p>
                <div className="relative mx-auto mt-6 h-[170px] w-[170px]">
                  <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
                    <circle cx="60" cy="60" r="50" stroke="rgba(255,255,255,0.12)" strokeWidth="10" fill="none" />
                    <motion.circle
                      cx="60"
                      cy="60"
                      r="50"
                      stroke={C.lime}
                      strokeWidth="10"
                      strokeLinecap="round"
                      fill="none"
                      animate={{ pathLength: Math.max(0.001, done / TASKS.length) }}
                      transition={{ duration: 0.7, ease: EASE }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-[44px] font-extrabold tabular-nums leading-none tracking-[-0.04em]">{pct}%</span>
                    <span className="mt-1 text-[12px] text-white/65">closed</span>
                  </div>
                </div>
                <AnimatePresence mode="wait">
                  <motion.p key={finished ? "f" : running ? "r" : "i"} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-5 text-center text-[15px] font-bold">
                    {finished ? "October closed in 2d 6h" : running ? `Working on: ${TASKS[Math.min(done, TASKS.length - 1)].name}` : "Ready when you are"}
                  </motion.p>
                </AnimatePresence>
              </div>
              <motion.button
                type="button"
                onClick={start}
                whileTap={{ scale: 0.97 }}
                disabled={running}
                className="flex items-center justify-center gap-2 rounded-xl py-3 text-[15px] font-bold disabled:opacity-70"
                style={{ background: C.lime, color: C.forest }}
              >
                {finished ? <RotateCcw size={16} /> : running ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
                {finished ? "Run it again" : running ? "Closing…" : "Run the close"}
              </motion.button>
            </div>

            {/* checklist */}
            <ul className="divide-y p-2 md:p-3" style={{ borderColor: C.line }}>
              {TASKS.map((t, i) => {
                const Icon = t.icon;
                const isDone = i < done;
                const isNow = i === done && running;
                return (
                  <li key={t.name} className="relative flex items-center gap-3 overflow-hidden rounded-xl px-3 py-3 md:gap-4" style={{ borderColor: C.line }}>
                    {isNow && !reduce && (
                      <motion.span
                        className="absolute inset-y-1 left-0 rounded-xl"
                        style={{ background: C.mint }}
                        initial={{ width: "0%" }}
                        animate={{ width: "100%" }}
                        transition={{ duration: STEP / 1000, ease: "linear" }}
                      />
                    )}
                    <span
                      className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors duration-300"
                      style={{ background: isDone ? C.green : C.paper, color: isDone ? "#fff" : C.body }}
                    >
                      {isDone ? (
                        <motion.span initial={reduce ? false : { scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 500, damping: 16 }}>
                          <Check size={17} strokeWidth={2.5} />
                        </motion.span>
                      ) : (
                        <Icon size={17} />
                      )}
                    </span>
                    <span className="relative min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] font-bold">{t.name}</span>
                      <span className="block truncate text-[12.5px]" style={{ color: C.muted }}>
                        {t.human ? (
                          <span className="inline-flex items-center gap-1.5">
                            <img src={`${CDN}avatar-hannah.webp`} alt="" className="inline h-4 w-4 rounded-full object-cover" /> {isDone ? "Signed off by Hannah, CFO" : t.detail}
                          </span>
                        ) : (
                          <>
                            {t.agent} · {isDone ? t.detail : isNow ? "working…" : "queued"}
                          </>
                        )}
                      </span>
                    </span>
                    <span className="relative hidden rounded-full px-2.5 py-1 text-[11.5px] font-semibold sm:block" style={{ background: C.paper, color: C.body, fontFamily: MONO }}>
                      {t.day}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </motion.div>
      </div>
    </section>
  );
}


