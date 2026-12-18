import { useState } from "react";
import { AnimatePresence, LazyMotion, MotionConfig, domAnimation, m } from "motion/react";
import type { Reading } from "../data/readings";
import { playClick } from "../lib/sound";

const SPAN: Record<Reading["size"], string> = {
  lg: "sm:col-span-2 lg:col-span-6",
  md: "lg:col-span-3",
  sm: "lg:col-span-4",
};

export default function ReadingGrid({ readings }: { readings: Reading[] }) {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 380, damping: 34 }}>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12" onKeyDown={(e) => e.key === "Escape" && setOpen(null)}>
          {readings.map((r) => {
            const isOpen = open === r.id;
            const panelId = `reading-${r.id}`;
            return (
              <m.li layout key={r.id} className={`reading relative rounded-[var(--radius-block)] bg-surface ${SPAN[r.size]} ${r.size === "lg" ? "has-ruler" : ""}`}>
                <m.button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => { playClick(isOpen ? 0.8 : 1); setOpen(isOpen ? null : r.id); }}
                  whileTap={{ scale: 0.985, y: 1 }}
                  transition={{ type: "spring", stiffness: 600, damping: 30 }}
                  className="relative block w-full p-5 text-left"
                >
                  <span aria-hidden="true" className={`led absolute right-5 top-5 ${r.kind === "production" ? "led-on" : ""}`} />
                  <m.span layout="position" className={`block font-display leading-none ${r.size === "lg" ? "text-[66px]" : "text-[42px]"}`} style={{ fontStretch: "80%" }}>
                    {r.value}
                  </m.span>
                  <span className="mt-2 block text-[17px]">{r.label}</span>
                  <span className="mt-1 flex items-baseline justify-between gap-3 font-mono text-[12px] text-muted">
                    <span>{r.window}</span>
                    <span className="text-signal">{isOpen ? "Fechar esquema" : "Ver esquema"}</span>
                  </span>
                </m.button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <m.dl
                      id={panelId}
                      key="detail"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden px-5 text-[15px]"
                    >
                      <div className="grid gap-3 border-t border-muted/30 py-4">
                        {([["Problema", r.detail.problem], ["Arquitetura", r.detail.architecture], ["Evidência", r.detail.evidence]] as const).map(([k, v]) => (
                          <div key={k}>
                            <dt className="font-mono text-[12px] text-signal">{k}</dt>
                            <dd>{v}</dd>
                          </div>
                        ))}
                      </div>
                    </m.dl>
                  )}
                </AnimatePresence>
              </m.li>
            );
          })}
        </ul>
      </MotionConfig>
    </LazyMotion>
  );
}
