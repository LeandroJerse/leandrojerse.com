import type { Evidence } from "../lib/knowledge";
import { translator, type Lang } from "../i18n";

/** One citable fact with the page that holds it. */
export default function Proof({ proof, lang }: { proof: Evidence; lang: Lang }) {
  const out = proof.href.startsWith("http");
  return (
    <>
      <a className="inv-link" href={proof.href} {...(out ? { target: "_blank", rel: "noopener" } : {})}>{proof.title}</a>
      {proof.study && <span className="proof-study">{translator(lang)("estudo")}</span>}
      {proof.text && <p>{proof.text}</p>}
      {proof.stack.length > 0 && <p className="proof-stack">{proof.stack.join(" · ")}</p>}
    </>
  );
}
