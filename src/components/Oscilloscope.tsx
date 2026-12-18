import { useEffect, useRef, useState } from "react";
import { LazyMotion, MotionConfig, domAnimation, m, useAnimationFrame, useReducedMotion, useSpring } from "motion/react";
import { sampleWave, wavePath } from "../lib/scope";
import { on } from "../lib/bus";
import { playClick } from "../lib/sound";
import PresenceWidget from "./PresenceWidget";

const W = 480;
const H = 200;
const REST = { freq: 2, amp: 0.55 };
const SPRING = { stiffness: 120, damping: 14 };

interface Props { city: string; timeZone: string; status: string }

export default function Oscilloscope({ city, timeZone, status }: Props) {
  const reduce = useReducedMotion();
  const freq = useSpring(REST.freq, SPRING);
  const amp = useSpring(REST.amp, SPRING);
  const [noise, setNoise] = useState(0.6);
  const [readout, setReadout] = useState({ f: REST.freq, a: REST.amp });
  const pathRef = useRef<SVGPathElement>(null);
  const phase = useRef(0);
  const drag = useRef<{ y: number; start: number } | null>(null);

  const draw = () => {
    const ys = sampleWave({ freq: freq.get(), amp: amp.get(), noise, phase: phase.current, samples: 160 });
    pathRef.current?.setAttribute("d", wavePath(ys, W, H));
  };

  useAnimationFrame((_, delta) => {
    if (reduce) return;
    phase.current += delta * 0.004;
    draw();
  });
  useEffect(draw);
  useEffect(() => on("calibrate", () => setNoise(0)), []);
  useEffect(() => {
    const id = window.setInterval(() => setReadout({ f: freq.get(), a: amp.get() }), 120);
    return () => window.clearInterval(id);
  }, [freq, amp]);

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    freq.set(0.75 + x * 5.25);
    amp.set(0.15 + (1 - y) * 0.8);
  };
  const rest = () => { freq.set(REST.freq); amp.set(REST.amp); };

  const quantize = (n: number) => Math.round(Math.max(0, Math.min(1, n)) * 20) / 20;
  const setNoiseStep = (next: number | ((prev: number) => number)) =>
    setNoise((prev) => {
      const v = quantize(typeof next === "function" ? next(prev) : next);
      if (v !== prev) playClick(0.8 + v * 0.6);
      return v;
    });
  const calibrated = noise < 0.05;

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <figure className="instrument rounded-[var(--radius-block)] border border-muted/30 bg-surface p-3" aria-label="Osciloscópio interativo">
          <div className="relative overflow-hidden rounded-[4px] bg-bg">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="block aspect-[12/5] w-full touch-none text-signal"
              onPointerMove={onPointerMove}
              onPointerLeave={rest}
              onPointerUp={rest}
              role="img"
              aria-label="Traço de sinal. Mova o cursor sobre o visor para mudar frequência e amplitude."
            >
              <g className="text-muted" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1">
                {Array.from({ length: 11 }, (_, i) => <line key={`v${i}`} x1={(i * W) / 10} x2={(i * W) / 10} y1="0" y2={H} />)}
                {Array.from({ length: 5 }, (_, i) => <line key={`h${i}`} y1={(i * H) / 4} y2={(i * H) / 4} x1="0" x2={W} />)}
              </g>
              <path ref={pathRef} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
          <div className="mt-3 flex items-center gap-4">
            <m.button
              type="button"
              role="slider"
              aria-label="Ruído do sinal"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(noise * 100)}
              aria-valuetext={calibrated ? "calibrado" : `${Math.round(noise * 100)}% de ruído`}
              onKeyDown={(e) => {
                if (e.key === "ArrowUp" || e.key === "ArrowRight") { e.preventDefault(); setNoiseStep((p) => p + 0.05); }
                if (e.key === "ArrowDown" || e.key === "ArrowLeft") { e.preventDefault(); setNoiseStep((p) => p - 0.05); }
                if (e.key === "Home") setNoiseStep(0);
              }}
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { y: e.clientY, start: noise }; }}
              onPointerMove={(e) => { if (drag.current) setNoiseStep(drag.current.start + (drag.current.y - e.clientY) / 120); }}
              onPointerUp={() => { drag.current = null; }}
              onPointerCancel={() => { drag.current = null; }}
              onLostPointerCapture={() => { drag.current = null; }}
              whileTap={{ scale: 0.96 }}
              className="knob relative size-14 shrink-0 cursor-grab touch-none rounded-full border border-muted/50 bg-bg active:cursor-grabbing"
            >
              <m.span
                aria-hidden="true"
                className="absolute inset-0"
                animate={{ rotate: -135 + noise * 270 }}
                transition={{ type: "spring", stiffness: 500, damping: 28 }}
              >
                <span className="absolute left-1/2 top-1.5 h-3.5 w-0.5 -translate-x-1/2 rounded-full bg-signal" />
              </m.span>
            </m.button>
            <dl className="grid min-w-0 flex-1 grid-cols-3 gap-1.5 font-mono text-[11px] sm:text-[12px]">
              <div><dt className="text-muted">freq</dt><dd>{readout.f.toFixed(2)} Hz</dd></div>
              <div><dt className="text-muted">amp</dt><dd>{readout.a.toFixed(2)} V</dd></div>
              <div>
                <dt className="text-muted">ruído</dt>
                <dd className="flex items-center gap-1.5">
                  <span aria-hidden="true" className={`led ${calibrated ? "led-on" : ""}`} />
                  {calibrated ? "calibrado" : `${Math.round(noise * 100)}%`}
                </dd>
              </div>
            </dl>
          </div>
          <figcaption className="mt-3 border-t border-muted/20 pt-2">
            <PresenceWidget compact city={city} timeZone={timeZone} status={status} />
          </figcaption>
        </figure>
      </MotionConfig>
    </LazyMotion>
  );
}
