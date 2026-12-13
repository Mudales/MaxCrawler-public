

"use client";

/**
 * Tallywise — Header section
 * Navigation and hero. A centred, bold headline rises out of a mask word by word over a fading dot
 * grid. Below it sits a live finance dashboard between two drifting green aurora glows full of
 * sparkles: KPI tiles count up, the cash-flow chart switches range, and the "Agents at work" feed
 * keeps adding real-looking finance tasks. A marquee of customer wordmarks closes the section.
 *
 * Self-contained section: drop this one file into any React page.
 * Needs: React 18+, Tailwind CSS, framer-motion, @hugeicons/react, @hugeicons/core-free-icons.
 * Fonts load from Google Fonts automatically.
 * Colours, fonts and every helper it uses live inside this file — no shared imports.
 */

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, animate, useInView, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUpRight01Icon, ArrowDown01Icon, Menu01Icon, Cancel01Icon, DashboardSquareIcon, File02Icon, BankIcon, ReceiptDollarIcon, ChartHistogramIcon, UserGroupIcon, Settings01Icon, Notification01Icon, Calendar03Icon, AnalyticsUpIcon, CheckmarkCircle02Icon, FlashIcon, Mail01Icon, Link04Icon, ScanIcon } from "@hugeicons/core-free-icons";

/* ---------- Icons: HugeIcons (free stroke-rounded set), kept at 16px or larger so they stay readable ---------- */
type IconProps = { size?: number; strokeWidth?: number; color?: string; fill?: string; stroke?: string; className?: string; style?: React.CSSProperties };
const hugeIcon = (icon: typeof ArrowUpRight01Icon) =>
  function Icon({ size = 24, strokeWidth = 1.8, color, fill, stroke, ...rest }: IconProps) {
    const solid = !!fill && fill !== "none";
    return <HugeiconsIcon icon={icon} size={Math.max(size, 16)} strokeWidth={strokeWidth} color={color ?? (solid ? fill : "currentColor")} {...(fill ? { fill } : {})} {...rest} />;
  };
const ArrowUpRight = hugeIcon(ArrowUpRight01Icon);
const ChevronDown = hugeIcon(ArrowDown01Icon);
const Menu = hugeIcon(Menu01Icon);
const X = hugeIcon(Cancel01Icon);
const LayoutGrid = hugeIcon(DashboardSquareIcon);
const FileText = hugeIcon(File02Icon);
const Landmark = hugeIcon(BankIcon);
const Receipt = hugeIcon(ReceiptDollarIcon);
const BarChart3 = hugeIcon(ChartHistogramIcon);
const Users = hugeIcon(UserGroupIcon);
const Settings = hugeIcon(Settings01Icon);
const Bell = hugeIcon(Notification01Icon);
const CalendarDays = hugeIcon(Calendar03Icon);
const TrendingUp = hugeIcon(AnalyticsUpIcon);
const CheckCircle2 = hugeIcon(CheckmarkCircle02Icon);
const Zap = hugeIcon(FlashIcon);
const Mail = hugeIcon(Mail01Icon);
const Link2 = hugeIcon(Link04Icon);
const ScanLine = hugeIcon(ScanIcon);

/* ---------- Design tokens ---------- */
const C = {
  bg: "#FFFFFE",
  paper: "#F4F7F3",
  ink: "#09150E",
  body: "#46574F",
  muted: "#7F8D86",
  line: "rgba(8,20,15,0.08)",
  green: "#08A35B",
  greenDeep: "#04663B",
  lime: "#C9F35B",
  mint: "#E4F6ED",
  forest: "#05291B",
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

/* ---------- Tally mark logo: four strokes and the gate ---------- */
function Logo({ size = 30 }: { size?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      className="flex items-center justify-center rounded-[9px]"
      style={{ width: size, height: size, background: C.green }}
      whileHover={reduce ? undefined : "go"}
      aria-hidden="true"
    >
      <svg width={size * 0.66} height={size * 0.66} viewBox="0 0 20 20">
        {[4, 8, 12, 16].map((x) => (
          <rect key={x} x={x - 1} y="3" width="2" height="14" rx="1" fill="#fff" />
        ))}
        <motion.rect
          x="1"
          y="9"
          width="18"
          height="2.4"
          rx="1.2"
          fill={C.lime}
          style={{ originX: "50%", originY: "50%" }}
          initial={{ rotate: -32 }}
          variants={{ go: { rotate: [-32, 32, -32], transition: { duration: 0.6 } } }}
        />
      </svg>
    </motion.span>
  );
}

/* ---------- Words rise out of a mask ---------- */
function RiseText({
  text,
  className = "",
  style,
  delay = 0,
  run = true,
  as = "h2",
  accent = [],
}: {
  text: string;
  className?: string;
  style?: React.CSSProperties;
  delay?: number;
  run?: boolean;
  as?: "h1" | "h2" | "p";
  accent?: number[];
}) {
  const reduce = useReducedMotion();
  const words = text.split(" ");
  return React.createElement(
    as,
    { className, style, "aria-label": text },
    words.map((w, i) => (
      <React.Fragment key={i}>
      <span aria-hidden="true" className="inline-block overflow-hidden pb-[0.22em] mb-[-0.14em] align-bottom">
        <motion.span
          className="inline-block"
          style={
            accent.includes(i)
              ? { background: `linear-gradient(100deg, ${C.green}, #18C46F 55%, #7BD83A)`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", paddingBottom: "0.2em", marginBottom: "-0.2em" }
              : undefined
          }
          initial={reduce ? false : { y: "110%", rotate: 7 }}
          animate={run ? { y: "0%", rotate: 0 } : undefined}
          transition={{ duration: 0.85, ease: EASE, delay: delay + i * 0.06 }}
        >
          {w}
        </motion.span>
      </span>
      {i < words.length - 1 ? " " : ""}
      </React.Fragment>
    ))
  );
}

/* ---------- Button with a shine sweep ---------- */
function Btn({ children, tone = "green", className = "" }: { children: React.ReactNode; tone?: "green" | "white" | "dark"; className?: string }) {
  const t = {
    green: { background: C.green, color: "#fff", boxShadow: "0 10px 24px -10px rgba(8,163,91,0.7), inset 0 1px 0 rgba(255,255,255,0.25)" },
    white: { background: "#fff", color: C.ink, boxShadow: `inset 0 0 0 1px ${C.line}, 0 6px 16px -10px rgba(8,20,15,0.25)` },
    dark: { background: C.ink, color: "#fff", boxShadow: "none" },
  }[tone];
  return (
    <motion.a
      href="#"
      whileTap={{ scale: 0.97 }}
      className={`group relative inline-flex items-center gap-2.5 overflow-hidden rounded-full py-2 pl-5 pr-2 text-[15px] font-semibold ${className}`}
      style={t}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 opacity-0 transition-all duration-700 group-hover:left-[120%] group-hover:opacity-100"
        style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)" }}
      />
      <span className="relative">{children}</span>
      <span
        className="relative flex h-8 w-8 items-center justify-center rounded-full transition-transform duration-500 group-hover:rotate-45"
        style={{ background: tone === "green" ? "rgba(255,255,255,0.2)" : tone === "white" ? C.mint : "rgba(255,255,255,0.14)", color: tone === "white" ? C.green : "#fff" }}
      >
        <ArrowUpRight size={16} />
      </span>
    </motion.a>
  );
}

/* ---------- Navigation ---------- */
const LINKS = [{ label: "Product", menu: true }, { label: "Agents", menu: true }, { label: "Pricing" }, { label: "Customers" }, { label: "Docs" }];

function Nav() {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const gid = useId();
  const [hover, setHover] = useState<string | null>(null);
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 12));
  useEffect(() => {
    if (!open) return;
    const close = () => window.innerWidth >= 1024 && setOpen(false);
    window.addEventListener("resize", close);
    return () => window.removeEventListener("resize", close);
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div
        className="transition-[background-color,box-shadow,backdrop-filter] duration-300"
        style={{
          background: scrolled || open ? "rgba(255,255,255,0.88)" : "#FFFFFE",
          backdropFilter: scrolled ? "blur(14px)" : "none",
          WebkitBackdropFilter: scrolled ? "blur(14px)" : "none",
          boxShadow: scrolled ? `0 1px 0 ${C.line}` : "none",
        }}
      >
        <nav className="mx-auto flex h-[76px] max-w-[1200px] items-center justify-between px-5 md:px-8">
          <a href="#" className="flex items-center gap-2.5" aria-label="Tallywise home">
            <Logo />
            <span className="text-[21px] font-extrabold tracking-[-0.03em]">Tallywise</span>
          </a>
          <ul className="hidden items-center gap-1 lg:flex" onMouseLeave={() => setHover(null)}>
            {LINKS.map((l) => (
              <li key={l.label} className="relative" onMouseEnter={() => setHover(l.label)}>
                {hover === l.label && <motion.span layoutId={`${gid}-nav`} className="absolute inset-0 rounded-full" style={{ background: C.paper }} transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                <a href="#" className="relative flex items-center gap-1 px-3.5 py-2 text-[15px] font-medium" style={{ color: C.body }}>
                  {l.label}
                  {l.menu && <ChevronDown size={16} />}
                </a>
              </li>
            ))}
          </ul>
          <div className="hidden items-center gap-3 lg:flex">
            <a href="#" className="text-[15px] font-semibold">
              Log in
            </a>
            <Btn>Start free trial</Btn>
          </div>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className="flex h-11 w-11 items-center justify-center rounded-full lg:hidden"
            style={{ background: C.paper }}
          >
            {open ? <X size={19} /> : <Menu size={19} />}
          </button>
        </nav>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="overflow-hidden border-t bg-white lg:hidden"
            style={{ borderColor: C.line }}
          >
            <div className="px-5 pb-6 pt-2">
              {LINKS.map((l) => (
                <a key={l.label} href="#" className="flex items-center justify-between border-b py-4 text-[17px] font-semibold" style={{ borderColor: C.line }}>
                  {l.label}
                  {l.menu && <ChevronDown size={17} style={{ color: C.muted }} />}
                </a>
              ))}
              <div className="mt-5 flex flex-col gap-2">
                <Btn className="justify-between">Start free trial</Btn>
                <a href="#" className="py-3 text-center text-[15px] font-semibold">
                  Log in
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

/* ---------- Aurora glows with sparkles ---------- */
function Aurora() {
  const reduce = useReducedMotion();
  const sparks = useMemo(() => {
    let s = 11;
    const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    return Array.from({ length: 46 }, () => {
      const side = r() < 0.5;
      return { x: side ? r() * 18 : 82 + r() * 18, y: 20 + r() * 75, size: r() < 0.8 ? 2 : 3, d: 2 + r() * 3, delay: r() * 3 };
    });
  }, []);
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 top-[22%]">
      {[
        { left: "-16%", c: "rgba(8,163,91,1)", c2: "rgba(150,226,60,0.75)" },
        { left: "66%", c: "rgba(8,163,91,1)", c2: "rgba(25,196,110,0.7)" },
      ].map((a, i) => (
        <motion.div
          key={i}
          className="absolute top-[6%] h-[88%] w-[50%] rounded-full"
          style={{ left: a.left, background: `radial-gradient(closest-side, ${a.c}, ${a.c2} 45%, rgba(255,255,255,0) 100%)`, filter: "blur(28px)" }}
          animate={reduce ? undefined : { y: [0, -24, 0], scale: [1, 1.06, 1] }}
          transition={{ duration: 9 + i * 2, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
      {sparks.map((p, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full bg-white"
          style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.size, height: p.size }}
          animate={reduce ? undefined : { opacity: [0.1, 1, 0.1] }}
          transition={{ duration: p.d, repeat: Infinity, delay: p.delay }}
        />
      ))}
    </div>
  );
}

/* ---------- Dashboard ---------- */
function useCount(to: number, run: boolean, decimals = 0, delay = 0) {
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : 0);
  useEffect(() => {
    if (!run || reduce) return;
    const c = animate(0, to, { duration: 1.6, delay, ease: EASE, onUpdate: (x) => setV(x) });
    return () => c.stop();
  }, [run, to, delay, reduce]);
  return v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

const FEED = [
  { icon: Landmark, color: "#08A35B", text: "Matched 214 Chase transactions to the ledger", who: "Reconciler" },
  { icon: Mail, color: "#E1379B", text: "Sent a friendly reminder to Northwind for INV-2087", who: "Collector" },
  { icon: ScanLine, color: "#2F5AFE", text: "Read 38 supplier invoices and coded them to GL", who: "Invoice Reader" },
  { icon: Receipt, color: "#0FB5A7", text: "Flagged a $640 dinner with no receipt", who: "Expense Checker" },
  { icon: CheckCircle2, color: "#08A35B", text: "Accrued October SaaS spend: $12,480", who: "Close Assistant" },
  { icon: Link2, color: "#E9A216", text: "Linked Stripe payout to 61 Shopify orders", who: "Reconciler" },
];

/* Cash in / cash out per month, in $k. 90D is a rolling 90-day window. The last month is projected. */
const MONTHS = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
const FLOW: Record<"30D" | "90D", { cin: number[]; cout: number[] }> = {
  "30D": { cin: [248, 296, 271, 334, 312, 371, 352, 412], cout: [201, 236, 229, 262, 255, 290, 281, 318] },
  "90D": { cin: [702, 781, 815, 901, 917, 1017, 1035, 1135], cout: [588, 640, 666, 727, 746, 807, 826, 889] },
};
const money = (k: number) => (k >= 1000 ? `$${(k / 1000).toFixed(2)}M` : `$${k}k`);

/* Bar chart: hover, tap or tab to a month to see its numbers; the tooltip glides to it */
function CashChart({ range, run }: { range: "30D" | "90D"; run: boolean }) {
  const reduce = useReducedMotion();
  const gid = useId();
  const last = MONTHS.length - 1;
  const [active, setActive] = useState(last);
  const data = FLOW[range];
  const max = Math.max(...data.cin, ...data.cout) * 1.08;
  const n = MONTHS.length;
  const i = active;
  const net = data.cin[i] - data.cout[i];
  const center = ((i + 0.5) / n) * 100;
  /* keep the tooltip inside the chart at both ends */
  const align = i <= 1 ? "0%" : i >= n - 2 ? "-100%" : "-50%";
  const anchor = i <= 1 ? `${(i / n) * 100}%` : i >= n - 2 ? `${((i + 1) / n) * 100}%` : `${center}%`;

  return (
    <div onMouseLeave={() => setActive(last)}>
      <div className="relative mt-4 h-[200px] md:h-[214px]">
        {[25, 50, 75].map((g) => (
          <span key={g} aria-hidden="true" className="absolute inset-x-0 border-t border-dashed" style={{ bottom: `${g * 0.6}%`, borderColor: C.line }} />
        ))}
        {/* bars sit in the lower 60% so the tooltip has room above */}
        <div className="absolute inset-x-0 bottom-0 flex h-[60%] items-end">
          {MONTHS.map((m, k) => {
            const on = k === i;
            return (
              <button
                key={m}
                type="button"
                onMouseEnter={() => setActive(k)}
                onFocus={() => setActive(k)}
                onClick={() => setActive(k)}
                aria-label={`${m}${k === last ? " (projected)" : ""}: cash in ${money(data.cin[k])}, cash out ${money(data.cout[k])}`}
                aria-pressed={on}
                className="relative flex h-full flex-1 items-end justify-center gap-1 px-[3px] outline-none md:gap-1.5 md:px-1.5"
              >
                {on && <motion.span layoutId={`${gid}-col`} aria-hidden="true" className="absolute -top-1 bottom-0 left-0.5 right-0.5 rounded-lg" style={{ background: "rgba(8,163,91,0.07)" }} transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <motion.span
                  className="relative block flex-1 rounded-t-md"
                  initial={reduce ? false : { height: "0%" }}
                  animate={run ? { height: `${(data.cin[k] / max) * 100}%`, background: on ? C.green : "#B9E9CC" } : undefined}
                  transition={{ height: { type: "spring", stiffness: 120, damping: 18, delay: 0.05 * k }, background: { duration: 0.2 } }}
                />
                <motion.span
                  className="relative block flex-1 rounded-t-md"
                  initial={reduce ? false : { height: "0%" }}
                  animate={run ? { height: `${(data.cout[k] / max) * 100}%`, background: on ? "#AEB9B3" : "#E9EDE8" } : undefined}
                  transition={{ height: { type: "spring", stiffness: 120, damping: 18, delay: 0.05 * k + 0.03 }, background: { duration: 0.2 } }}
                />
              </button>
            );
          })}
        </div>
        <motion.div
          aria-live="polite"
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={run ? { opacity: 1, y: 0, left: anchor, x: align } : undefined}
          transition={{ opacity: { delay: 1 }, y: { delay: 1 }, left: { type: "spring", stiffness: 380, damping: 32 }, x: { type: "spring", stiffness: 380, damping: 32 } }}
          className="pointer-events-none absolute top-0 z-10 w-[148px] rounded-xl bg-white p-2.5 text-[11.5px]"
          style={{ boxShadow: "0 10px 26px -12px rgba(8,20,15,0.35), 0 0 0 1px rgba(8,20,15,0.05)" }}
        >
          <p className="font-bold">
            {MONTHS[i]} 2026 <span style={{ color: C.muted, fontWeight: 500 }}>· {i === last ? "projected" : "actual"}</span>
          </p>
          <p className="mt-1 flex items-center gap-1.5" style={{ color: C.body }}>
            <span className="h-2 w-2 rounded-full" style={{ background: C.green }} /> Cash in <b className="ml-auto tabular-nums text-[#09150E]">{money(data.cin[i])}</b>
          </p>
          <p className="flex items-center gap-1.5" style={{ color: C.body }}>
            <span className="h-2 w-2 rounded-full bg-[#C4CDC7]" /> Cash out <b className="ml-auto tabular-nums text-[#09150E]">{money(data.cout[i])}</b>
          </p>
          <p className="mt-1 flex items-center justify-between border-t pt-1" style={{ borderColor: C.line }}>
            <span style={{ color: C.muted }}>Net</span>
            <b className="tabular-nums" style={{ color: C.green }}>+{money(net)}</b>
          </p>
        </motion.div>
      </div>
      <div className="mt-2 flex text-[11px]" style={{ fontFamily: MONO }}>
        {MONTHS.map((m, k) => (
          <span key={m} className="flex-1 text-center transition-colors" style={{ color: k === i ? C.ink : C.muted, fontWeight: k === i ? 600 : 400 }}>
            {m}
          </span>
        ))}
      </div>
    </div>
  );
}

function Dashboard() {
  const ref = useRef<HTMLDivElement>(null);
  const run = useInView(ref, { once: true, amount: 0.35 });
  const live = useInView(ref, { margin: "0px" });
  const reduce = useReducedMotion();
  const gid = useId();
  const [range, setRange] = useState<"30D" | "90D">("30D");
  const [feed, setFeed] = useState(() => FEED.slice(0, 3).map((f, i) => ({ ...f, id: i })));
  const next = useRef(3);

  useEffect(() => {
    if (!live || reduce) return;
    const t = setInterval(() => {
      const f = FEED[next.current % FEED.length];
      const id = next.current;
      next.current += 1;
      setFeed((cur) => [{ ...f, id }, ...cur].slice(0, 3));
    }, 2600);
    return () => clearInterval(t);
  }, [live, reduce]);

  const matched = useCount(4812, run, 0, 0.3);
  const chased = useCount(86.4, run, 1, 0.4);
  const hours = useCount(61, run, 0, 0.5);
  const pct = 82;

  const kpis = [
    { label: "Transactions matched", value: matched, delta: "+18%", icon: Landmark },
    { label: "Overdue invoices chased", value: `$${chased}k`, delta: "+9.4%", icon: Mail },
    { label: "Finance hours saved", value: hours, delta: "+26%", icon: TrendingUp },
  ];

  return (
    <div ref={ref} className="relative mx-auto max-w-[1080px]">
      <div className="overflow-hidden rounded-[22px] p-1.5 md:rounded-[28px] md:p-2" style={{ background: "rgba(255,255,255,0.7)", boxShadow: "0 50px 100px -40px rgba(4,41,26,0.45), inset 0 0 0 1px rgba(255,255,255,0.9)" }}>
        <div className="flex overflow-hidden rounded-[18px] bg-[#FBFBFA] md:rounded-[22px]" style={{ boxShadow: `inset 0 0 0 1px ${C.line}` }}>
          {/* rail */}
          <aside className="hidden w-[64px] shrink-0 flex-col items-center gap-3 py-5 sm:flex" style={{ background: `linear-gradient(180deg, ${C.green}, ${C.greenDeep})` }}>
            <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                {[4, 8, 12, 16].map((x) => (
                  <rect key={x} x={x - 1} y="3" width="2" height="14" rx="1" fill="#fff" />
                ))}
                <rect x="1" y="9" width="18" height="2.4" rx="1.2" fill={C.lime} transform="rotate(-32 10 10)" />
              </svg>
            </span>
            {[LayoutGrid, FileText, Landmark, Receipt, BarChart3, Users, Settings].map((Icon, i) => (
              <span key={i} className="flex h-9 w-9 items-center justify-center rounded-xl text-white" style={{ background: i === 0 ? "rgba(255,255,255,0.22)" : "transparent", opacity: i === 0 ? 1 : 0.75 }}>
                <Icon size={17} />
              </span>
            ))}
          </aside>
          <div className="min-w-0 flex-1 p-3 sm:p-4 md:p-6">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[15px] font-bold md:text-[16px]">Month-end close</p>
              <div className="flex items-center gap-2">
                <span className="hidden items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[12px] font-medium sm:flex" style={{ boxShadow: `inset 0 0 0 1px ${C.line}`, color: C.body }}>
                  <CalendarDays size={16} /> Oct 1 – Oct 31, 2026
                </span>
                <span className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-white" style={{ boxShadow: `inset 0 0 0 1px ${C.line}` }}>
                  <Bell size={16} />
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white" style={{ background: C.green }}>
                    4
                  </span>
                </span>
                <img src={`${CDN}avatar-nina.webp`} alt="" className="h-8 w-8 rounded-full object-cover" />
              </div>
            </div>
            <p className="mt-4 text-[19px] font-bold tracking-[-0.02em] md:text-[22px]">Morning, Nina 👋</p>
            <p className="text-[13px]" style={{ color: C.muted }}>
              Your agents worked overnight. October is 82% closed.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2.5 md:mt-5 md:grid-cols-4 md:gap-3">
              {/* bold tile */}
              <div className="relative overflow-hidden rounded-2xl p-3.5 text-white md:p-4" style={{ background: `linear-gradient(145deg, ${C.green}, ${C.greenDeep})` }}>
                <div aria-hidden="true" className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(#fff 1px, transparent 1px)", backgroundSize: "10px 10px" }} />
                <div className="relative flex items-center justify-between">
                  <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
                    <circle cx="20" cy="20" r="16" stroke="rgba(255,255,255,0.25)" strokeWidth="5" fill="none" />
                    <motion.circle
                      cx="20"
                      cy="20"
                      r="16"
                      stroke={C.lime}
                      strokeWidth="5"
                      strokeLinecap="round"
                      fill="none"
                      transform="rotate(-90 20 20)"
                      initial={reduce ? false : { pathLength: 0 }}
                      animate={run ? { pathLength: pct / 100 } : undefined}
                      transition={{ duration: 1.6, ease: EASE, delay: 0.3 }}
                    />
                  </svg>
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold">Day 2</span>
                </div>
                <p className="relative mt-3 text-[24px] font-extrabold tracking-[-0.03em] md:text-[28px]">{pct}%</p>
                <p className="relative text-[12px] text-white/80 md:text-[12.5px]">Close progress</p>
              </div>
              {kpis.map((k) => {
                const Icon = k.icon;
                return (
                  <div key={k.label} className="rounded-2xl bg-white p-3.5 md:p-4" style={{ boxShadow: `inset 0 0 0 1px ${C.line}` }}>
                    <div className="flex items-center justify-between">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl text-white" style={{ background: C.green }}>
                        <Icon size={16} />
                      </span>
                      <span className="flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: C.mint, color: C.greenDeep }}>
                        <TrendingUp size={16} /> {k.delta}
                      </span>
                    </div>
                    <p className="mt-3 text-[22px] font-extrabold tabular-nums tracking-[-0.03em] md:text-[26px]">{k.value}</p>
                    <p className="text-[12px] md:text-[12.5px]" style={{ color: C.muted }}>
                      {k.label}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 grid gap-3 md:grid-cols-[1.35fr_1fr] [&>*]:min-w-0">
              <div className="rounded-2xl bg-white p-4" style={{ boxShadow: `inset 0 0 0 1px ${C.line}` }}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[14.5px] font-bold">Cash flow forecast</p>
                  <div className="flex rounded-full p-1" style={{ background: C.paper }} role="group" aria-label="Range">
                    {(["30D", "90D"] as const).map((r) => (
                      <button key={r} type="button" onClick={() => setRange(r)} aria-pressed={range === r} className="relative rounded-full px-3 py-1 text-[12px] font-semibold" style={{ color: range === r ? "#fff" : C.body }}>
                        {range === r && <motion.span layoutId={`${gid}-range`} className="absolute inset-0 rounded-full" style={{ background: C.green }} transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                        <span className="relative">{r}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <CashChart range={range} run={run} />
              </div>

              <div className="flex flex-col rounded-2xl bg-white p-4" style={{ boxShadow: `inset 0 0 0 1px ${C.line}` }}>
                <div className="flex items-center justify-between">
                  <p className="text-[14.5px] font-bold">Agents at work</p>
                  <span className="flex items-center gap-1.5 text-[11.5px] font-semibold" style={{ color: C.green }}>
                    <motion.span className="h-1.5 w-1.5 rounded-full" style={{ background: C.green }} animate={reduce ? undefined : { opacity: [1, 0.25, 1] }} transition={{ duration: 1.2, repeat: Infinity }} />
                    Live
                  </span>
                </div>
                <ul className="relative mt-3 flex h-[204px] flex-col gap-2 overflow-hidden">
                  <AnimatePresence initial={false} mode="popLayout">
                    {feed.map((f) => {
                      const Icon = f.icon;
                      return (
                        <motion.li
                          key={f.id}
                          layout
                          initial={{ opacity: 0, y: -16, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, transition: { duration: 0.2 } }}
                          transition={{ type: "spring", stiffness: 300, damping: 28 }}
                          className="flex h-[62px] shrink-0 items-center gap-2.5 rounded-xl bg-white px-2.5"
                          style={{ boxShadow: `inset 0 0 0 1px ${C.line}` }}
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white" style={{ background: f.color }}>
                            <Icon size={16} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[12.5px] font-semibold leading-snug" title={f.text}>{f.text}</span>
                            <span className="text-[11px]" style={{ color: C.muted }}>
                              {f.who} · just now
                            </span>
                          </span>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>
                <a href="#" className="mt-3 flex items-center justify-center gap-2 rounded-xl py-2.5 text-[13px] font-bold text-white" style={{ background: C.green }}>
                  <Zap size={16} /> Run month-end close
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Fictional customer wordmarks ---------- */
const BRANDS = [
  { n: "Copperleaf", s: { fontWeight: 800, letterSpacing: "-0.04em" } },
  { n: "NORTHWIND", s: { fontWeight: 600, letterSpacing: "0.16em", fontSize: 15 } },
  { n: "Bluefin Labs", s: { fontWeight: 700 } },
  { n: "maple&co", s: { fontWeight: 500, fontStyle: "italic" } },
  { n: "Orbitly", s: { fontWeight: 800 } },
  { n: "HALDEN", s: { fontFamily: MONO, letterSpacing: "0.12em", fontSize: 15 } },
  { n: "Sproutly", s: { fontWeight: 700, letterSpacing: "-0.02em" } },
  { n: "Ferro Goods", s: { fontWeight: 600 } },
];

function Marquee() {
  const reduce = useReducedMotion();
  const row = [...BRANDS, ...BRANDS];
  return (
    <div className="mx-auto max-w-[1000px] px-5 pb-20 pt-14 md:pb-24">
      <p className="text-center text-[14px] font-medium" style={{ color: C.muted }}>
        Finance teams at 2,400+ growing companies close faster with Tallywise
      </p>
      <div className="mt-6 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_15%,#000_85%,transparent)]">
        <motion.div className="flex w-max gap-14" animate={reduce ? undefined : { x: ["0%", "-50%"] }} transition={{ duration: 32, repeat: Infinity, ease: "linear" }}>
          {row.map((b, i) => (
            <span key={i} aria-hidden={i >= BRANDS.length} className="flex shrink-0 items-center gap-2 text-[19px]" style={{ color: "#7A877F", ...(b.s as React.CSSProperties) }}>
              <span className="h-4 w-4 rotate-45 rounded-[4px]" style={{ background: "#B4BEB9" }} />
              {b.n}
            </span>
          ))}
        </motion.div>
      </div>
    </div>
  );
}

/* ---------- Section ---------- */
export default function HeaderTallywise() {
  const reduce = useReducedMotion();
  return (
    <section className="relative overflow-clip" style={{ background: C.bg, fontFamily: SANS, color: C.ink, overflowAnchor: "none" }}>
      <Fonts />
      <Nav />
      <div className="relative pt-[124px] md:pt-[148px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[76px] h-[520px]"
          style={{ backgroundImage: "radial-gradient(rgba(8,20,15,0.14) 1px, transparent 1px)", backgroundSize: "16px 16px", maskImage: "linear-gradient(180deg, #000, transparent 85%)", WebkitMaskImage: "linear-gradient(180deg, #000, transparent 85%)" }}
        />
        <div className="relative mx-auto max-w-[900px] px-5 text-center md:px-8">
          <motion.a
            href="#"
            initial={reduce ? false : { opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="group inline-flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3 text-[13.5px] font-medium"
            style={{ boxShadow: `0 0 0 1px ${C.line}, 0 6px 14px -10px rgba(8,20,15,0.3)` }}
          >
            <span className="rounded-full px-2.5 py-0.5 text-[12px] font-bold text-white" style={{ background: C.green }}>
              New
            </span>
            Collections agent now chases invoices for you
            <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" style={{ color: C.green }} />
          </motion.a>
          <RiseText
            as="h1"
            text="Close the books in 3 days with AI finance agents"
            accent={[7, 8, 9]}
            delay={0.1}
            className="mx-auto mt-6 max-w-[860px] text-[42px] font-extrabold leading-[1.04] tracking-[-0.045em] sm:text-[56px] lg:text-[72px] [text-wrap:balance]"
          />
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.6 }}
            className="mx-auto mt-6 max-w-[560px] text-[17px] leading-[1.6] md:text-[18px]"
            style={{ color: C.body }}
          >
            Agents read invoices, match every bank line, chase late payers and prepare the close. Your team reviews and signs off.
          </motion.p>
          <motion.div initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.75 }} className="mt-8 flex flex-wrap justify-center gap-3">
            <Btn>Start free trial</Btn>
            <Btn tone="white">Book a demo</Btn>
          </motion.div>
          <motion.div initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[13px]" style={{ color: C.muted }}>
            <span>Syncs with</span>
            {[
              { s: "quickbooks", n: "QuickBooks" },
              { s: "xero", n: "Xero" },
              { s: "sage", n: "Sage" },
            ].map((l) => (
              <span key={l.s} className="flex items-center gap-1.5 font-semibold" style={{ color: C.body }}>
                <img src={`${CDN}logo-${l.s}.svg`} alt="" className="h-4 w-4" /> {l.n}
              </span>
            ))}
          </motion.div>
        </div>
        <div className="relative mt-14 px-4 md:mt-16 md:px-8">
          <Aurora />
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 80, rotateX: 14 }}
            whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 1.2, ease: EASE }}
            style={{ perspective: 1400, transformOrigin: "50% 0%" }}
          >
            <Dashboard />
          </motion.div>
        </div>
      </div>
      <Marquee />
    </section>
  );
}


