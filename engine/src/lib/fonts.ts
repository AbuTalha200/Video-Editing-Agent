/**
 * Local font registry.
 *
 * The repo already ships OFL fonts (Plus Jakarta Sans, Inter, Anton, JetBrains Mono,
 * Kaushan Script, Caveat Brush, Barlow Condensed, Archivo Black). Loading them from
 * public/fonts keeps renders deterministic and offline — no Google Fonts CDN call,
 * which is also what made style skills break on machines without internet.
 */
import { continueRender, delayRender, staticFile } from "remotion";

export interface FontFaceDef {
  family: string;
  file: string;
  weight?: string;
  style?: string;
}

export const FONT_FACES: FontFaceDef[] = [
  { family: "PlusJakartaSans", file: "fonts/PlusJakartaSans.woff2", weight: "200 800" },
  { family: "Inter", file: "fonts/Inter.woff2", weight: "100 900" },
  { family: "Anton", file: "fonts/Anton.woff2", weight: "400" },
  { family: "ArchivoBlack", file: "fonts/ArchivoBlack.woff2", weight: "400" },
  { family: "JetBrainsMono", file: "fonts/JetBrainsMono-400.woff2", weight: "400" },
  { family: "KaushanScript", file: "fonts/KaushanScript.woff2", weight: "400" },
  { family: "CaveatBrush", file: "fonts/CaveatBrush.woff2", weight: "400" },
  { family: "BarlowCondensed", file: "fonts/BarlowCondensed-600.woff2", weight: "600" },
  { family: "PatrickHand", file: "fonts/PatrickHand.woff2", weight: "400" },
];

let started = false;

/** Inject @font-face rules once and block the frame until they are ready. */
export function ensureFonts(): void {
  if (started || typeof document === "undefined") return;
  started = true;

  const handle = delayRender("Loading engine fonts");
  const style = document.createElement("style");
  style.id = "vea-engine-fonts";
  style.textContent = FONT_FACES.map(
    (f) => `@font-face{font-family:'${f.family}';src:url('${staticFile(f.file)}') format('woff2');font-weight:${f.weight ?? "400"};font-style:${f.style ?? "normal"};font-display:block;}`
  ).join("\n");
  document.head.appendChild(style);

  const loads = FONT_FACES.map((f) => document.fonts.load(`400 16px '${f.family}'`).catch(() => undefined));
  Promise.all(loads)
    .then(() => continueRender(handle))
    .catch(() => continueRender(handle));
}
