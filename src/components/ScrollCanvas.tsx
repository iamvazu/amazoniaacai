'use client';

/**
 * ScrollCanvas.tsx
 * ---------------------------------------------------------------------------
 * The "scroll-world" engine.
 *
 * Renders a full-bleed, fixed-position background layer behind all content and
 * binds page scroll progress (0 -> 1) to `video.currentTime` (0 -> duration).
 *
 * Design notes:
 *  - A single `requestAnimationFrame` loop owns all mutation. Scroll events only
 *    write a number to a ref; they never touch the DOM. This keeps scrolling on
 *    the compositor thread and avoids layout thrash.
 *  - `currentTime` is LERPed toward the target rather than snapped, which hides
 *    decoder latency and produces the buttery "scrubbing" feel.
 *  - The loop parks itself (cancels rAF) once the delta falls below EPSILON and
 *    wakes on the next scroll — no idle CPU burn.
 *  - If `/assets/scroll_optimized.mp4` is missing or fails to decode, we fall
 *    back to a procedurally-animated açaí-gradient canvas that is ALSO driven by
 *    scroll progress, so the site is fully functional with zero video assets.
 *    Drop the mp4 into /public/assets/ later and it takes over automatically.
 * ---------------------------------------------------------------------------
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { versioned } from '@/data/assetVersions';

/* -------------------------------------------------------------------------- */
/*  Tuning                                                                     */
/* -------------------------------------------------------------------------- */

/** Smoothing factor: higher = snappier, lower = silkier. 0 < LERP <= 1 */
const LERP = 0.12;
/** Below this delta (seconds) we consider the scrub settled and park the loop. */
const EPSILON = 0.0015;
/**
 * Video path relative to /public, stamped with a content hash.
 *
 * next.config.js serves /assets/* as `immutable`, which tells the browser never
 * to revalidate. That promise is only honest for URLs that change when the bytes
 * change — without the hash, a re-encoded video is invisible to anyone who has
 * already loaded the page, and refreshing does not help. `scripts/stamp-assets.mjs`
 * regenerates the hash on every dev start and build.
 */
const VIDEO_SRC = versioned('/assets/scroll_optimized.mp4', 'scrollVideo');
/** Poster shown while metadata loads. Stamped for the same reason. */
const POSTER_SRC = versioned('/assets/poster.jpg', 'scrollPoster');
/**
 * Fraction of the scroll-world section over which the video plays. The
 * remainder is a hold on the final frame. Must match SCROLL_HOLD in
 * ScrollOverlays.tsx.
 */
const SCROLL_HOLD = 0.9;
/**
 * Dive D composes the hero cup dead-centre, but the copy is anchored left — so
 * for the finale we nudge the whole frame right and scale a touch to avoid an
 * edge gap. Cheaper and sharper than re-cropping the encode, and it can ease in.
 */
const FINALE_FROM = 0.78;
const FINALE_SHIFT_PCT = 4;
/* Must be > 1 + 2 * (shift/100), or translating exposes a bare edge. */
const FINALE_SCALE = 1.09;

type EngineState = 'loading' | 'video' | 'fallback';

/**
 * Non-standard video attributes React does not type. `webkit-playsinline` is
 * still required by older iOS builds to keep the video from going fullscreen,
 * and `disableRemotePlayback` hides the AirPlay affordance on a decorative video.
 */
const extraVideoAttrs = {
  'webkit-playsinline': 'true',
  disableRemotePlayback: '',
} as unknown as React.VideoHTMLAttributes<HTMLVideoElement>;

export interface ScrollCanvasProps {
  /** Override the video source if you host it on a CDN. */
  src?: string;
  /**
   * CSS selector for the element the scrub is measured against. Must be the
   * same element ScrollOverlays uses, or the cards and the footage drift apart.
   * Falls back to whole-document progress if the element is not found.
   */
  target?: string;
  /** Called with 0–1 scroll progress on every frame. Optional. */
  onProgress?: (progress: number) => void;
}

/* -------------------------------------------------------------------------- */
/*  Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function ScrollCanvas({
  src = VIDEO_SRC,
  target = '#our-acai',
  onProgress,
}: ScrollCanvasProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fallbackRef = useRef<HTMLCanvasElement | null>(null);

  /** Latest scroll progress, 0–1. Written by the scroll listener. */
  const targetProgress = useRef(0);
  /** Smoothed progress that actually drives the render. */
  const currentProgress = useRef(0);
  /** Active rAF handle so we can park/resume the loop. */
  const rafId = useRef<number | null>(null);
  /** True once metadata has resolved and duration is a finite number. */
  const durationRef = useRef(0);

  const [state, setState] = useState<EngineState>('loading');
  const [reducedMotion, setReducedMotion] = useState(false);
  /** 0 → 1 across the finale, drives the framing nudge. */
  const [finale, setFinale] = useState(0);

  /* ---------------------------------------------------------------------- */
  /*  Scroll progress measurement                                            */
  /* ---------------------------------------------------------------------- */

  const measure = useCallback(() => {
    let raw: number;

    const el = target ? document.querySelector<HTMLElement>(target) : null;

    if (el) {
      // Progress across the scroll-world section only. The page continues below
      // it (menu, catering, footer), and those sections have opaque backgrounds
      // — so the video must finish exactly when the section does.
      const rect = el.getBoundingClientRect();
      const startY = rect.top + window.scrollY;
      const runway = el.offsetHeight - window.innerHeight;
      const linear = runway > 0 ? (window.scrollY - startY) / runway : 0;
      // Finish the video before the section does, leaving a hold on the final
      // frame. Must match SCROLL_HOLD in ScrollOverlays.
      raw = linear / SCROLL_HOLD;
    } else {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      raw = scrollable > 0 ? window.scrollY / scrollable : 0;
    }

    targetProgress.current = Math.min(1, Math.max(0, raw));
  }, [target]);

  /* ---------------------------------------------------------------------- */
  /*  Fallback painter — procedural açaí gradient driven by progress         */
  /* ---------------------------------------------------------------------- */

  const paintFallback = useCallback((p: number, time: number) => {
    const canvas = fallbackRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width: w, height: h } = canvas;
    // Base wash: deep ink -> berry as the user descends.
    const base = ctx.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, `rgb(${10 + p * 24}, ${15 + p * 4}, ${13 + p * 40})`);
    base.addColorStop(1, `rgb(${6 + p * 20}, ${12 + p * 2}, ${11 + p * 30})`);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    // Three drifting radial "pulp" blobs. Positions are a function of scroll
    // progress plus a slow time term so it never feels frozen.
    const blobs: { x: number; y: number; r: number; color: [number, number, number] }[] = [
      {
        x: w * (0.22 + 0.34 * Math.sin(p * Math.PI * 1.4 + time * 0.00012)),
        y: h * (0.28 + 0.24 * Math.cos(p * Math.PI * 1.1 + time * 0.00009)),
        r: Math.max(w, h) * (0.55 + 0.12 * p),
        color: [5, 93, 43], // Amazon green
      },
      {
        x: w * (0.78 - 0.3 * Math.cos(p * Math.PI * 1.7 + time * 0.0001)),
        y: h * (0.68 - 0.3 * Math.sin(p * Math.PI * 1.3 + time * 0.00007)),
        r: Math.max(w, h) * (0.6 + 0.18 * p),
        color: [59, 7, 100], // Berry purple
      },
      {
        x: w * (0.5 + 0.26 * Math.sin(p * Math.PI * 2.1 + time * 0.00014)),
        y: h * (0.5 + 0.3 * Math.cos(p * Math.PI * 0.9 + time * 0.00011)),
        r: Math.max(w, h) * (0.32 + 0.1 * (1 - p)),
        color: [250, 204, 21], // Toucan yellow (kept subtle)
      },
    ];

    ctx.globalCompositeOperation = 'lighter';
    blobs.forEach((b, i) => {
      const alpha = i === 2 ? 0.1 + 0.06 * Math.sin(p * Math.PI) : 0.42;
      const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      g.addColorStop(0, `rgba(${b.color[0]}, ${b.color[1]}, ${b.color[2]}, ${alpha})`);
      g.addColorStop(1, `rgba(${b.color[0]}, ${b.color[1]}, ${b.color[2]}, 0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
    ctx.globalCompositeOperation = 'source-over';

    // Fine grain so the gradient does not band on wide displays.
    ctx.fillStyle = 'rgba(255,255,255,0.014)';
    for (let i = 0; i < 140; i += 1) {
      const gx = (Math.sin(i * 12.9898 + p) * 43758.5453) % 1;
      const gy = (Math.sin(i * 78.233 + p) * 43758.5453) % 1;
      ctx.fillRect(Math.abs(gx) * w, Math.abs(gy) * h, 1.5, 1.5);
    }
  }, []);

  /** Size the fallback canvas to the viewport at device pixel ratio. */
  const sizeFallbackCanvas = useCallback(() => {
    const canvas = fallbackRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = '100%';
    canvas.style.height = '100%';
  }, []);

  /* ---------------------------------------------------------------------- */
  /*  Reduced-motion detection                                               */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReducedMotion(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  /* ---------------------------------------------------------------------- */
  /*  Video wiring                                                           */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let settled = false;

    const handleReady = () => {
      if (settled) return;
      // A zero/NaN/Infinity duration means the file is unusable for scrubbing.
      if (!Number.isFinite(video.duration) || video.duration <= 0) {
        settled = true;
        setState('fallback');
        return;
      }
      settled = true;
      durationRef.current = video.duration;
      setState('video');
      // Nudge off frame zero so the first painted frame is not black.
      try {
        video.currentTime = 0.001;
      } catch {
        /* Safari can throw pre-seekable; harmless. */
      }
    };

    const handleError = () => {
      if (settled) return;
      settled = true;
      setState('fallback');
    };

    video.addEventListener('loadedmetadata', handleReady);
    video.addEventListener('canplay', handleReady);
    video.addEventListener('error', handleError);
    video.addEventListener('stalled', handleError);

    // Hard timeout: if nothing resolves in 6s (404, blocked, slow CDN), fall back.
    const timeout = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        setState('fallback');
      }
    }, 6000);

    // Kick the load explicitly — some browsers defer preload="auto" indefinitely.
    try {
      video.load();
    } catch {
      handleError();
    }

    return () => {
      window.clearTimeout(timeout);
      video.removeEventListener('loadedmetadata', handleReady);
      video.removeEventListener('canplay', handleReady);
      video.removeEventListener('error', handleError);
      video.removeEventListener('stalled', handleError);
    };
  }, [src]);

  /* ---------------------------------------------------------------------- */
  /*  The single rAF render loop                                             */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    if (state === 'loading') return;

    if (state === 'fallback') sizeFallbackCanvas();

    const tick = (time: number) => {
      rafId.current = null;

      const target = targetProgress.current;
      const delta = target - currentProgress.current;

      // Snap instantly for users who asked for reduced motion.
      currentProgress.current += reducedMotion ? delta : delta * LERP;

      const p = currentProgress.current;
      onProgress?.(p);

      // Ease the finale framing nudge in over the last stretch.
      const f = Math.min(1, Math.max(0, (p - FINALE_FROM) / (1 - FINALE_FROM)));
      const eased = f * f * (3 - 2 * f); // smoothstep
      setFinale((prev) => (Math.abs(prev - eased) > 0.004 ? eased : prev));

      if (state === 'video') {
        const video = videoRef.current;
        const duration = durationRef.current;
        if (video && duration > 0) {
          const nextTime = p * duration;
          // Only seek when the move is meaningful — redundant seeks stall decoders.
          if (Math.abs(video.currentTime - nextTime) > EPSILON) {
            try {
              video.currentTime = nextTime;
            } catch {
              /* Seek can throw mid-buffer on Safari; next frame retries. */
            }
          }
        }
      } else {
        paintFallback(p, time);
      }

      // Park the loop once we have converged AND (for the fallback) allow the
      // ambient drift to keep running so the background is never fully static.
      const converged = Math.abs(delta) < EPSILON;
      const ambient = state === 'fallback' && !reducedMotion;
      if (!converged || ambient) {
        rafId.current = requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      measure();
      if (rafId.current === null) {
        rafId.current = requestAnimationFrame(tick);
      }
    };

    const onResize = () => {
      if (state === 'fallback') sizeFallbackCanvas();
      wake();
    };

    measure();
    wake();

    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);

    return () => {
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      if (rafId.current !== null) cancelAnimationFrame(rafId.current);
      rafId.current = null;
    };
  }, [state, reducedMotion, measure, onProgress, paintFallback, sizeFallbackCanvas]);

  /* ---------------------------------------------------------------------- */
  /*  Render                                                                 */
  /* ---------------------------------------------------------------------- */

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 -z-10 h-[100svh] w-screen overflow-hidden bg-ink"
    >
      {/* --- Video layer (hidden until we know it works) --- */}
      <video
        ref={videoRef}
        /* will-change + translateZ promote the video to its own compositor
           layer, so repeated seeks never trigger a main-thread repaint. */
        style={{
          willChange: 'transform',
          transform: `translateZ(0) translateX(${finale * FINALE_SHIFT_PCT}%) scale(${
            1 + finale * (FINALE_SCALE - 1)
          })`,
        }}
        className={`h-full w-full object-cover transition-opacity duration-700 ${
          state === 'video' ? 'opacity-100' : 'opacity-0'
        }`}
        src={src}
        poster={POSTER_SRC}
        muted
        playsInline
        preload="auto"
        tabIndex={-1}
        {...extraVideoAttrs}
      />

      {/* --- Procedural fallback layer --- */}
      {state === 'fallback' && (
        <canvas ref={fallbackRef} className="absolute inset-0 h-full w-full" />
      )}

      {/* --- Loading state --- */}
      {state === 'loading' && (
        <div className="absolute inset-0 grid place-items-center bg-ink">
          <div className="flex flex-col items-center gap-4">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/15 border-t-toucan" />
            <p className="text-xs uppercase tracking-[0.3em] text-cream/40">
              Harvesting
            </p>
          </div>
        </div>
      )}

      {/* --- Legibility scrim over whatever is behind --- */}
      <div className="scrim absolute inset-0" />
    </div>
  );
}
