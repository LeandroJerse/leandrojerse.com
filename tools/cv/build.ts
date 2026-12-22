/** Builds the public résumé in the three languages: `bun run cv` (needs `tectonic` on PATH). */
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CV, LANGS, type Lang } from "../../src/i18n";
import { profile } from "../../src/data/profile";
import { cv } from "./content";

const esc = (s: string) => s.replace(/[&%$#_{}]/g, "\\$&").replace(/\|/g, "\\textbar{}").replace(/•/g, "\\textbullet{}");
const url = (s: string) => s.replace(/[%#&]/g, "\\$&");
const bare = (s: string) => s.replace(/^https:\/\/(www\.)?|\/$/g, "");

function tex(lang: Lang): string {
  const c = cv[lang];
  const items = (list: string[]) => `\\begin{itemize}\n${list.map((i) => `\\item ${esc(i)}`).join("\n")}\n\\end{itemize}`;
  const { github, linkedin } = profile.links;
  return String.raw`\documentclass[11pt,a4paper]{article}
\usepackage[top=1.15cm,bottom=1cm,left=1.6cm,right=1.6cm]{geometry}
\usepackage{fontspec}
\usepackage[default]{sourcesanspro}
\usepackage[${c.babel}${lang === "es" ? ",es-noshorthands,es-noindentfirst" : ""}]{babel}
\usepackage{xcolor,titlesec,enumitem}
\usepackage[hidelinks,pdfauthor={${profile.name}},pdftitle={${profile.name} - AI Engineer},pdflang={${c.pdfLang}}]{hyperref}
\definecolor{primary}{HTML}{1A1A75}
\pagestyle{empty}\setlength{\parindent}{0pt}\setlength{\parskip}{1.5pt}\raggedright
\titleformat{\section}{\fontsize{13}{15}\selectfont\bfseries\color{primary}}{}{0em}{}[\vspace{-7pt}{\color{primary!50}\rule{\linewidth}{0.4pt}}]
\titlespacing*{\section}{0pt}{6pt}{1pt}
\setlist[itemize]{label=\textbullet,leftmargin=1.3em,itemsep=1.2pt,topsep=1.5pt,parsep=0pt,partopsep=0pt}
\begin{document}\fontsize{10.5}{12.9}\selectfont
{\fontsize{22}{25}\selectfont\bfseries\color{primary} ${esc(profile.name)}}\par
{\fontsize{12.5}{15}\selectfont\color{primary} ${esc(c.tagline)}}\par
\href{mailto:${profile.email}}{\color{primary}${profile.email}} \textbar{} ${c.phone} \textbar{} \href{https://leandrojerse.com${lang === "pt" ? "" : `/${lang}/`}}{\color{primary}leandrojerse.com}\par
\href{${linkedin}}{\color{primary}${bare(linkedin)}} \textbar{} \href{${github}}{\color{primary}${bare(github)}}\par
\section*{${esc(c.summary[0])}}
${esc(c.summary[1])}
\section*{${esc(c.experience.heading)}}
\textbf{${esc(c.experience.company)}}\par
\textit{${esc(c.experience.roles)}}
${items(c.experience.items)}
\section*{${esc(c.projects.heading)}}
${c.projects.list.map((p) => `${p.href ? `\\href{${url(p.href)}}{\\textbf{\\color{primary}${esc(p.title)}}}` : `\\textbf{${esc(p.title)}}`}\n${items(p.items)}`).join("\n")}
\section*{${esc(c.skills.heading)}}
${c.skills.list.map(([k, v]) => `\\textbf{${esc(k)}:} ${esc(v)}\\par`).join("\n")}
\section*{${esc(c.education.heading)}}
\textbf{${esc(c.education.degree)}}\par
${esc(c.education.period)}
\section*{${esc(c.languages.heading)}}
${c.languages.list.map(esc).join(" \\textbar{} ")}
\end{document}
`;
}

const dir = mkdtempSync(join(tmpdir(), "cv-"));
try {
  for (const lang of LANGS) {
    writeFileSync(join(dir, `${lang}.tex`), tex(lang));
    const run = Bun.spawnSync(["tectonic", `${lang}.tex`], { cwd: dir, stdout: "inherit", stderr: "inherit" });
    if (!run.success) throw new Error(`tectonic failed for ${lang}`);
    copyFileSync(join(dir, `${lang}.pdf`), `public${CV[lang]}`);
    console.log(`public${CV[lang]}`);
  }
} finally { rmSync(dir, { recursive: true, force: true }); }
