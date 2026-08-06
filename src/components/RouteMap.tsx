'use client';

/**
 * RouteMap.tsx
 * ---------------------------------------------------------------------------
 * Animated Bay Area route map — the van's day, 9:00 AM in San Francisco to
 * 6:00 PM in San José.
 *
 * How it works:
 *  - The coastline and both highways are real geography, projected from
 *    lat/lon onto a 900×760 viewBox (see `mapGeometry` / `highways`).
 *  - A single rAF loop advances a clock from hour 9 to hour 18.
 *  - The van's position is NOT a linear walk along the path. Each stop declares
 *    both a clock time and a position `t` on each highway, and we piecewise-lerp
 *    between them — so the van is genuinely at Palo Alto at 1:00 PM, and it
 *    slows through the dense mid-Peninsula stretch exactly like real traffic.
 *  - `SVGGeometryElement.getPointAtLength()` converts `t` into x/y, and sampling
 *    a second point just ahead gives the heading, so the van banks into curves.
 *
 * Everything is driven by `routeStops` in menuData.ts. Change the schedule
 * there and the map, the timeline and the stop list all follow.
 * ---------------------------------------------------------------------------
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import {
  BRAND,
  ROUTE_END_HOUR,
  ROUTE_START_HOUR,
  highways,
  mapGeometry,
  routeStops,
  type HighwayId,
} from '@/data/menuData';

/* -------------------------------------------------------------------------- */
/*  Tuning                                                                     */
/* -------------------------------------------------------------------------- */

/** Real seconds it takes to play the whole 9-hour day once. */
const DAY_DURATION_S = 22;
/** Pause (in real seconds) when the van reaches a stop. */
const STOP_DWELL_S = 0.55;

/**
 * Geometry is projected into 900x760; this crop trims the dead water margins.
 * The container is given the identical aspect ratio so there is no letterboxing
 * — which means SVG user units map linearly onto container percentages, and the
 * HTML label chips can be positioned to the exact same coordinates as the SVG
 * markers. (Rendering the labels as HTML rather than <text> buys real font
 * rendering, chip backgrounds and sane z-ordering.)
 */
const CROP = { x: 34, y: 46, w: 866, h: 646 };
const VIEW_BOX = `${CROP.x} ${CROP.y} ${CROP.w} ${CROP.h}`;

/** SVG user coordinate -> container percentage. */
const pctX = (x: number) => ((x - CROP.x) / CROP.w) * 100;
const pctY = (y: number) => ((y - CROP.y) / CROP.h) * 100;

/**
 * Landmasses are painted as "land everywhere, then cut the water out". Building
 * them the other way round (fill each landmass) needs open paths closed against
 * the canvas corners, which produces self-intersecting rings that fill wrong.
 * Two closed water polygons over a land background is unambiguous.
 */
function waterPolygons(pacific: string, bayWest: string, bayEast: string) {
  const asLine = (d: string) => d.replace('M', 'L');
  return {
    // Pacific: down the coast, then out to the left edge of the canvas.
    pacific: `M46 0 ${asLine(pacific)} L0 760 L0 0 Z`,
    // Bay: south along the peninsula shore, north along the East Bay shore.
    bay: `M196 0 ${asLine(bayWest)} ${asLine(bayEast)} L253 0 Z`,
  };
}

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                    */
/* -------------------------------------------------------------------------- */

/** Convert a decimal hour (13.5) into a label ("1:30 PM"). */
function formatHour(hour: number): string {
  const h24 = Math.floor(hour);
  const mins = Math.round((hour - h24) * 60);
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, '0')} ${suffix}`;
}

/**
 * Piecewise-linear map from clock hour to position along the highway.
 * Between two stops the van moves at a constant rate; the stop table therefore
 * fully controls the pacing.
 */
function hourToT(hour: number, highway: HighwayId): number {
  const stops = routeStops;
  if (hour <= stops[0].hour) return stops[0].t[highway];
  const last = stops[stops.length - 1];
  if (hour >= last.hour) return last.t[highway];

  for (let i = 0; i < stops.length - 1; i += 1) {
    const a = stops[i];
    const b = stops[i + 1];
    if (hour >= a.hour && hour <= b.hour) {
      const span = b.hour - a.hour;
      const k = span === 0 ? 0 : (hour - a.hour) / span;
      return a.t[highway] + (b.t[highway] - a.t[highway]) * k;
    }
  }
  return last.t[highway];
}

/** Index of the most recently reached stop, or -1 before the day starts. */
function activeStopIndex(hour: number): number {
  let idx = 0;
  for (let i = 0; i < routeStops.length; i += 1) {
    if (hour + 0.001 >= routeStops[i].hour) idx = i;
  }
  return idx;
}

/* -------------------------------------------------------------------------- */
/*  The van                                                                    */
/* -------------------------------------------------------------------------- */

function Van() {
  return (
    // Drawn around its own origin so the parent can translate + rotate freely.
    <g transform="translate(-26 -15) scale(1.05)">
      {/* ground shadow */}
      <ellipse cx="26" cy="30" rx="24" ry="4.5" fill="#000" opacity="0.35" />

      {/* body — boxy compact van, Honda-ish proportions */}
      <path
        d="M4 12 L4 24 Q4 27 7 27 L45 27 Q48 27 48 24 L48 14 Q48 11 45.5 10.2
           L34 6.4 Q32.6 6 31 6 L7 6 Q4 6 4 9 Z"
        fill="#f8fafc"
        stroke="#0a0f0d"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />

      {/* windscreen + side glass */}
      <path d="M32.4 8 L43.4 11.6 Q45.6 12.3 45.6 14.2 L45.6 15.4 L32.4 15.4 Z" fill="#7dd3fc" opacity="0.85" />
      <rect x="19.5" y="8" width="11" height="7.4" rx="1.2" fill="#7dd3fc" opacity="0.85" />
      <rect x="7.5" y="8" width="10" height="7.4" rx="1.2" fill="#7dd3fc" opacity="0.85" />

      {/* brand livery */}
      <rect x="4" y="17.5" width="30" height="6" fill="#055d2b" />
      <rect x="4" y="23.5" width="30" height="2.2" fill="#facc15" />
      <circle cx="11" cy="20.5" r="2.4" fill="#facc15" />
      <text x="15.5" y="22.4" fontSize="4.6" fontWeight="800" fill="#f8fafc" letterSpacing="0.2">
        AÇAÍ
      </text>

      {/* wheels */}
      <circle cx="14" cy="27" r="4.6" fill="#0a0f0d" />
      <circle cx="14" cy="27" r="1.9" fill="#94a3b8" />
      <circle cx="39" cy="27" r="4.6" fill="#0a0f0d" />
      <circle cx="39" cy="27" r="1.9" fill="#94a3b8" />

      {/* headlight */}
      <rect x="45.6" y="16.5" width="2.6" height="2.6" rx="1" fill="#fde68a" />
    </g>
  );
}

/* -------------------------------------------------------------------------- */
/*  Highway shield                                                             */
/* -------------------------------------------------------------------------- */

function Shield({ id, label, active }: { id: HighwayId; label: string; active: boolean }) {
  const fill = active ? '#facc15' : 'rgba(255,255,255,0.12)';
  const text = active ? '#0a0f0d' : '#f8fafc';
  return id === 'i280' ? (
    <svg viewBox="0 0 34 30" className="h-6 w-7" aria-hidden="true">
      <path d="M17 1 Q31 4 31 13 Q31 24 17 29 Q3 24 3 13 Q3 4 17 1 Z" fill={fill} />
      <text x="17" y="20" textAnchor="middle" fontSize="12" fontWeight="800" fill={text}>
        {label}
      </text>
    </svg>
  ) : (
    <svg viewBox="0 0 34 30" className="h-6 w-7" aria-hidden="true">
      <path d="M17 1 L31 8 L31 21 L17 29 L3 21 L3 8 Z" fill={fill} />
      <text x="17" y="20" textAnchor="middle" fontSize="11" fontWeight="800" fill={text}>
        {label}
      </text>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function RouteMap() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const pathRefs = useRef<Record<HighwayId, SVGPathElement | null>>({
    us101: null,
    i280: null,
  });

  const inView = useInView(sectionRef, { amount: 0.25 });

  const [highwayId, setHighwayId] = useState<HighwayId>('us101');
  const [hour, setHour] = useState(ROUTE_START_HOUR);
  const [playing, setPlaying] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [van, setVan] = useState({ x: 162, y: 111, angle: 0 });
  const [pathLength, setPathLength] = useState(0);

  const hourRef = useRef(ROUTE_START_HOUR);
  const rafRef = useRef<number | null>(null);
  const lastTs = useRef<number | null>(null);
  const dwellUntil = useRef(0);
  const lastStopSeen = useRef(-1);

  const highway = useMemo(
    () => highways.find((h) => h.id === highwayId) ?? highways[0],
    [highwayId],
  );

  const water = useMemo(
    () => waterPolygons(mapGeometry.pacific, mapGeometry.bayWest, mapGeometry.bayEast),
    [],
  );

  const activeIdx = activeStopIndex(hour);
  const activeStop = routeStops[activeIdx];
  const dayProgress =
    (hour - ROUTE_START_HOUR) / (ROUTE_END_HOUR - ROUTE_START_HOUR);

  /* ---------------------------------------------------------------------- */
  /*  Reduced motion                                                         */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) setPlaying(false);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  /* ---------------------------------------------------------------------- */
  /*  Place the van for a given hour                                         */
  /* ---------------------------------------------------------------------- */

  const placeVan = useCallback(
    (h: number) => {
      const path = pathRefs.current[highwayId];
      if (!path) return;
      const len = path.getTotalLength();
      if (!len) return;

      const t = hourToT(h, highwayId);
      const at = Math.min(len, Math.max(0, t * len));
      const p = path.getPointAtLength(at);
      // Sample slightly ahead (or behind, at the very end) for the heading.
      const ahead = path.getPointAtLength(Math.min(len, at + 6));
      const behind = path.getPointAtLength(Math.max(0, at - 6));
      const angle = (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI;

      setVan({ x: p.x, y: p.y, angle });
    },
    [highwayId],
  );

  /* Measure the path and seat the van whenever the highway changes. */
  useEffect(() => {
    const path = pathRefs.current[highwayId];
    if (path) setPathLength(path.getTotalLength());
    placeVan(hourRef.current);
  }, [highwayId, placeVan]);

  /* ---------------------------------------------------------------------- */
  /*  Clock loop                                                             */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    if (!playing || !inView || reducedMotion) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastTs.current = null;
      return;
    }

    const span = ROUTE_END_HOUR - ROUTE_START_HOUR;

    const tick = (ts: number) => {
      if (lastTs.current === null) lastTs.current = ts;
      const dt = (ts - lastTs.current) / 1000;
      lastTs.current = ts;

      let next = hourRef.current;

      if (ts / 1000 >= dwellUntil.current) {
        next += (dt / DAY_DURATION_S) * span;

        // Loop back to the start of the day.
        if (next >= ROUTE_END_HOUR) {
          next = ROUTE_END_HOUR;
          dwellUntil.current = ts / 1000 + 1.6;
          lastStopSeen.current = routeStops.length - 1;
          hourRef.current = next;
          setHour(next);
          placeVan(next);
          rafRef.current = requestAnimationFrame((t2) => {
            hourRef.current = ROUTE_START_HOUR;
            setHour(ROUTE_START_HOUR);
            lastStopSeen.current = -1;
            lastTs.current = t2;
            rafRef.current = requestAnimationFrame(tick);
          });
          return;
        }

        // Dwell briefly on arrival at each stop.
        const idx = activeStopIndex(next);
        if (idx !== lastStopSeen.current) {
          lastStopSeen.current = idx;
          if (idx > 0) dwellUntil.current = ts / 1000 + STOP_DWELL_S;
        }
      }

      hourRef.current = next;
      setHour(next);
      placeVan(next);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastTs.current = null;
    };
  }, [playing, inView, reducedMotion, placeVan]);

  /* ---------------------------------------------------------------------- */
  /*  Manual seeking                                                         */
  /* ---------------------------------------------------------------------- */

  const seek = useCallback(
    (h: number) => {
      const clamped = Math.min(ROUTE_END_HOUR, Math.max(ROUTE_START_HOUR, h));
      hourRef.current = clamped;
      lastStopSeen.current = activeStopIndex(clamped);
      dwellUntil.current = 0;
      setHour(clamped);
      placeVan(clamped);
    },
    [placeVan],
  );

  /* Traveled vs remaining, for the two-tone route line. */
  const travelled = hourToT(hour, highwayId) * pathLength;

  return (
    <section
      ref={sectionRef}
      id="locations"
      className="relative z-10 scroll-mt-24 overflow-hidden border-t border-white/5 bg-ink"
    >
      <div className="pointer-events-none absolute inset-0 bg-amazon-radial opacity-60" />

      <div className="pad-safe-x relative mx-auto max-w-7xl py-16 sm:py-20 lg:px-8 lg:py-28">
        {/* ================= Heading ================= */}
        <motion.div
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl"
        >
          <p className="eyebrow">Find the Van</p>
          <h2 className="mt-4 text-fluid-h2 font-display font-black">
            9 AM San Francisco.
            <br />
            <span className="text-gradient-acai">6 PM San José.</span>
          </h2>
          <p className="mt-5 text-cream/60">
            No storefront, no franchise. One van, ninety minutes a stop, all the way down
            the Peninsula on 101 and 280. Routes shift daily —{' '}
            <a
              href={BRAND.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-toucan underline-offset-4 hover:underline"
            >
              {BRAND.instagram}
            </a>{' '}
            posts where we are parked before we open.
          </p>
        </motion.div>

        {/* ================= Controls ================= */}
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1">
            {highways.map((h) => {
              const active = h.id === highwayId;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setHighwayId(h.id)}
                  aria-pressed={active}
                  className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                    active ? 'bg-white/10 text-cream' : 'text-cream/50 hover:text-cream/80'
                  }`}
                >
                  <Shield id={h.id} label={h.shield} active={active} />
                  {h.name}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setPlaying((v) => !v)}
            className="btn-secondary !px-5 !py-2.5 !text-[13px]"
            aria-label={playing ? 'Pause the route animation' : 'Play the route animation'}
          >
            {playing ? '❙❙  Pause' : '▶  Play'}
          </button>

          <span className="hidden text-xs text-cream/40 sm:inline">{highway.blurb}</span>
        </div>

        {/* ================= Map + stop list ================= */}
        <div className="mt-6 grid gap-5 lg:grid-cols-[1.5fr_minmax(260px,1fr)] lg:gap-6">
          {/* ---------- Map ---------- */}
          <div
            className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#04121c]"
            style={{ aspectRatio: `${CROP.w} / ${CROP.h}` }}
          >
            <svg
              viewBox={VIEW_BOX}
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full"
              role="img"
              aria-label={`Map of the ${BRAND.name} van route from San Francisco to San José along ${highway.name}`}
            >
              <defs>
                <linearGradient id="rm-land" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#0d2a1a" />
                  <stop offset="100%" stopColor="#0a1c22" />
                </linearGradient>
                <linearGradient id="rm-water" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#071f2e" />
                  <stop offset="100%" stopColor="#04121c" />
                </linearGradient>
                <linearGradient id="rm-done" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#facc15" />
                  <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
                <filter id="rm-glow" x="-60%" y="-60%" width="220%" height="220%">
                  <feGaussianBlur stdDeviation="7" result="b" />
                  <feMerge>
                    <feMergeNode in="b" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* land everywhere, then cut the two bodies of water out */}
              <rect x="0" y="0" width="900" height="760" fill="url(#rm-land)" />
              <path d={water.pacific} fill="url(#rm-water)" />
              <path d={water.bay} fill="url(#rm-water)" />

              {/* coastline strokes */}
              <path d={mapGeometry.pacific} fill="none" stroke="#1e5c3a" strokeWidth="2" opacity="0.75" />
              <path d={mapGeometry.bayWest} fill="none" stroke="#1e5c3a" strokeWidth="2" opacity="0.75" />
              <path d={mapGeometry.bayEast} fill="none" stroke="#1e5c3a" strokeWidth="2" opacity="0.6" />

              {/* water labels */}
              <text x="455" y="300" fill="#3b7f9e" fontSize="17" opacity="0.55" letterSpacing="4">
                SAN FRANCISCO BAY
              </text>
              <text
                x="95"
                y="520"
                fill="#3b7f9e"
                fontSize="15"
                opacity="0.4"
                letterSpacing="4"
                transform="rotate(-63 95 520)"
              >
                PACIFIC OCEAN
              </text>

              {/* the inactive highway, drawn faintly for context */}
              {highways
                .filter((h) => h.id !== highwayId)
                .map((h) => (
                  <path
                    key={h.id}
                    ref={(el) => {
                      pathRefs.current[h.id] = el;
                    }}
                    d={h.d}
                    fill="none"
                    stroke="#f8fafc"
                    strokeWidth="3"
                    strokeLinecap="round"
                    opacity="0.1"
                    strokeDasharray="10 9"
                  />
                ))}

              {/* active highway — casing, remaining, travelled */}
              <path d={highway.d} fill="none" stroke="#020806" strokeWidth="13" strokeLinecap="round" />
              <path
                ref={(el) => {
                  pathRefs.current[highwayId] = el;
                }}
                d={highway.d}
                fill="none"
                stroke="#f8fafc"
                strokeWidth="6"
                strokeLinecap="round"
                opacity="0.22"
              />
              {pathLength > 0 && (
                <path
                  d={highway.d}
                  fill="none"
                  stroke="url(#rm-done)"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={`${travelled} ${pathLength}`}
                  filter="url(#rm-glow)"
                />
              )}

              {/* stop markers — numbered only; names live in the HTML chips */}
              {routeStops.map((stop, i) => {
                const reached = i <= activeIdx;
                const current = i === activeIdx;
                return (
                  <g key={stop.id}>
                    {current && (
                      <circle cx={stop.x} cy={stop.y} r="16" fill="#facc15" opacity="0.2">
                        <animate
                          attributeName="r"
                          values="12;28;12"
                          dur="2.4s"
                          repeatCount="indefinite"
                        />
                        <animate
                          attributeName="opacity"
                          values="0.35;0;0.35"
                          dur="2.4s"
                          repeatCount="indefinite"
                        />
                      </circle>
                    )}
                    <circle
                      cx={stop.x}
                      cy={stop.y}
                      r={current ? 11 : 9}
                      fill={reached ? '#facc15' : '#0a1c22'}
                      stroke={reached ? '#04121c' : '#f8fafc'}
                      strokeWidth="2.5"
                    />
                    <text
                      x={stop.x}
                      y={stop.y + 4}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="800"
                      fill={reached ? '#04121c' : '#f8fafc'}
                      opacity={reached ? 1 : 0.7}
                    >
                      {i + 1}
                    </text>
                  </g>
                );
              })}

              {/* the van */}
              <g
                transform={`translate(${van.x} ${van.y}) rotate(${van.angle})`}
                style={{ transition: 'none' }}
              >
                <Van />
              </g>
            </svg>

            {/* ---------- Label chips ----------
                 Positioned in container percentages that line up exactly with
                 the SVG markers (see CROP). Rendered as HTML so they get real
                 font rendering and a readable backdrop over the map. */}
            {routeStops.map((stop, i) => {
              const current = i === activeIdx;
              const reached = i <= activeIdx;
              const anchorEnd = stop.label.anchor === 'end';
              return (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    seek(stop.hour);
                  }}
                  aria-label={`Jump to ${stop.city} at ${stop.time}`}
                  className={`absolute z-10 hidden -translate-y-1/2 whitespace-nowrap rounded-lg border
                              px-2 py-1 text-left leading-tight backdrop-blur-sm transition-all
                              duration-300 sm:block ${
                                current
                                  ? 'z-20 border-toucan/70 bg-ink/90 shadow-[0_0_20px_-4px_rgba(250,204,21,0.6)]'
                                  : 'border-white/10 bg-ink/70 hover:border-white/30'
                              }`}
                  style={{
                    left: `${pctX(stop.x + stop.label.dx)}%`,
                    top: `${pctY(stop.y + stop.label.dy + 8)}%`,
                    transform: `translate(${anchorEnd ? '-100%' : '0'}, -50%)`,
                  }}
                >
                  <span
                    className={`block text-[11px] font-bold sm:text-xs ${
                      current ? 'text-toucan' : reached ? 'text-cream' : 'text-cream/60'
                    }`}
                  >
                    {stop.city}
                  </span>
                  <span
                    className={`block text-[10px] font-semibold tabular-nums ${
                      reached ? 'text-cream/60' : 'text-cream/35'
                    }`}
                  >
                    {stop.time}
                  </span>
                </button>
              );
            })}

            {/* live clock */}
            <div className="pointer-events-none absolute bottom-5 left-5 z-20 rounded-2xl border border-white/10 bg-black/75 px-4 py-3 backdrop-blur-md">
              <div className="text-[10px] uppercase tracking-[0.25em] text-cream/45">
                Now serving
              </div>
              <div className="mt-1 font-display text-2xl font-black text-cream">
                {activeStop.city}
              </div>
              <div className="mt-0.5 font-display text-sm font-bold tabular-nums text-toucan">
                {formatHour(hour)}
              </div>
            </div>
          </div>

          {/* ---------- Stop list ---------- */}
          <div className="flex flex-col gap-2">
            {routeStops.map((stop, i) => {
              const current = i === activeIdx;
              const passed = i < activeIdx;
              return (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => seek(stop.hour)}
                  className={`group relative flex items-start gap-4 rounded-2xl border p-4 text-left transition-all duration-300 ${
                    current
                      ? 'border-toucan/60 bg-toucan/10'
                      : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                  }`}
                >
                  {/* connector rail */}
                  {i < routeStops.length - 1 && (
                    <span
                      className={`absolute left-[30px] top-[52px] h-[calc(100%-36px)] w-px ${
                        passed ? 'bg-toucan/50' : 'bg-white/10'
                      }`}
                    />
                  )}

                  <span
                    className={`relative z-10 mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-black transition-colors ${
                      current
                        ? 'bg-toucan text-ink'
                        : passed
                          ? 'bg-toucan/35 text-ink'
                          : 'border border-white/25 bg-ink text-cream/50'
                    }`}
                  >
                    {i + 1}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="font-display text-base font-bold text-cream">
                        {stop.city}
                      </span>
                      <span
                        className={`shrink-0 font-display text-sm font-bold tabular-nums ${
                          current ? 'text-toucan' : 'text-cream/45'
                        }`}
                      >
                        {stop.time}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-xs text-cream/50">{stop.area}</span>
                    {current && stop.note && (
                      <span className="mt-2 block text-xs text-cream/70">{stop.note}</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ================= Timeline scrubber ================= */}
        <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.2em] text-cream/40">
            <span>9:00 AM</span>
            <span className="font-display text-sm normal-case tracking-normal text-toucan">
              {formatHour(hour)}
            </span>
            <span>6:00 PM</span>
          </div>

          <div className="relative mt-3">
            <div className="h-1.5 w-full rounded-full bg-white/10" />
            <div
              className="pointer-events-none absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-amazon via-toucan to-toucan"
              style={{ width: `${Math.max(0, Math.min(1, dayProgress)) * 100}%`, height: 6 }}
            />
            {/* stop ticks */}
            {routeStops.map((stop) => {
              const p =
                (stop.hour - ROUTE_START_HOUR) / (ROUTE_END_HOUR - ROUTE_START_HOUR);
              return (
                <span
                  key={stop.id}
                  title={`${stop.city} · ${stop.time}`}
                  className={`pointer-events-none absolute top-1/2 h-3 w-0.5 -translate-y-1/2 rounded-full ${
                    hour >= stop.hour ? 'bg-ink/60' : 'bg-white/30'
                  }`}
                  style={{ left: `${p * 100}%` }}
                />
              );
            })}
            <input
              type="range"
              min={ROUTE_START_HOUR}
              max={ROUTE_END_HOUR}
              step={0.05}
              value={hour}
              onChange={(e) => {
                setPlaying(false);
                seek(Number(e.target.value));
              }}
              aria-label="Scrub through the van's day"
              /*
               * A transparent overlay is undiscoverable on touch and gives no
               * focus affordance, so the input is invisible but its THUMB is
               * real — 24px, brand-coloured, and keyboard focusable.
               */
              className="route-scrub absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent"
            />
            {/* Visual thumb. The native thumb below it is transparent but keeps
                the 24px hit area and keyboard focus ring. */}
            <span
              className="pointer-events-none absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2
                         rounded-full border-2 border-ink bg-toucan shadow-[0_0_16px_-2px_rgba(250,204,21,0.9)]"
              style={{ left: `${Math.max(0, Math.min(1, dayProgress)) * 100}%` }}
            />
          </div>

          <p className="mt-4 text-[11px] leading-relaxed text-cream/35">
            Sample schedule — the real route shifts daily with weather, permits and
            events. Check {BRAND.instagram} each morning for the day&apos;s stops.
          </p>
        </div>
      </div>
    </section>
  );
}
