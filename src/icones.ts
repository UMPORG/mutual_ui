/**
 * App icon family («folha» base): plain data + string renderer, no React (`IconeApp` draws it; `svgIconeApp` gives
 * the SVG for favicons, scripts/gerar-icones.mjs). 24-unit grid; base = square with alternating corners (7 / 2.5);
 * live area 4.5–19.5; stroke 2, round caps and joins; shapes ≥ 2.5, gaps ≥ 1.5. Roles: `p` main shape, `r`
 * highlight, `s` secondary (white 72 %), `k` cut-out in the base colour. Glyph white (≥ 5.0:1); forced colours:
 * Canvas / CanvasText.
 */
import type { MutualAppId } from "./apps";

export type PapelGlifo = "p" | "r" | "s" | "k";
export type FormaGlifo =
  | { t: "traco"; d: string; papel?: PapelGlifo; /** Stroke width when 2 is too heavy. */ w?: number }
  | { t: "cheio"; d: string; papel?: PapelGlifo }
  | { t: "circulo"; x: number; y: number; r: number; traco?: boolean; papel?: PapelGlifo };

export const BASE_ICONE = "M7 0H21.5A2.5 2.5 0 0 1 24 2.5V17A7 7 0 0 1 17 24H2.5A2.5 2.5 0 0 1 0 21.5V7A7 7 0 0 1 7 0Z";

/** The tile colour of each app (= `--app-marca` in css/tokens.css; tests/icones.test.ts keeps them equal). */
export const COR_MARCA_APP: Record<MutualAppId, string> = {
  portal: "#1f6f36",
  backoffice: "#1e4fa8",
  eventos: "#7430b8",
  simplex: "#8f6700",
  saude: "#15803d",
  qr: "#4a6785",
  dns: "#475569",
  assistente: "#00797a",
  protocolos: "#b84a00",
  monitor: "#6b7500",
  cartao: "#1f6f36",
  carta: "#14532d",
  comunicacao: "#c9313f",
  rh: "#735a48",
};

export const GLIFOS_APPS: Record<MutualAppId, readonly FormaGlifo[]> = {
  portal: [
    { t: "traco", d: "M7.5 18.5V11a4.5 4.5 0 0 1 9 0v7.5" },
    { t: "cheio", d: "M10.5 18.5v-5.25a1.5 1.5 0 0 1 3 0v5.25Z", papel: "r" },
    { t: "traco", d: "M5 19.25h14", papel: "s" },
  ],
  backoffice: [
    { t: "cheio", d: "M12 4.5l7.25 4.75H4.75Z", papel: "r" },
    { t: "traco", d: "M7.5 12v4M12 12v4M16.5 12v4" },
    { t: "traco", d: "M5 19h14", papel: "s" },
  ],
  eventos: [
    { t: "traco", d: "M7.5 7h9a2.5 2.5 0 0 1 2.5 2.5v7a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 16.5v-7A2.5 2.5 0 0 1 7.5 7Z" },
    { t: "cheio", d: "M4 10.5V9.5A3.5 3.5 0 0 1 7.5 6h9A3.5 3.5 0 0 1 20 9.5v1Z" },
    { t: "traco", d: "M9 4.25v2.5M15 4.25v2.5" },
    { t: "circulo", x: 15, y: 15, r: 1.9, papel: "r" },
  ],
  simplex: [
    { t: "cheio", d: "M11 13V6.5A6.5 6.5 0 1 0 17.5 13Z" },
    { t: "cheio", d: "M13 11V4.5A6.5 6.5 0 0 1 19.5 11Z", papel: "r" },
  ],
  saude: [
    {
      t: "cheio",
      d: "M10.5 4.75h3a1.25 1.25 0 0 1 1.25 1.25v3.75H18.5a1.25 1.25 0 0 1 1.25 1.25v2a1.25 1.25 0 0 1-1.25 1.25h-3.75V18a1.25 1.25 0 0 1-1.25 1.25h-3A1.25 1.25 0 0 1 9.25 18v-3.75H5.5A1.25 1.25 0 0 1 4.25 13v-2A1.25 1.25 0 0 1 5.5 9.75h3.75V6a1.25 1.25 0 0 1 1.25-1.25Z",
      papel: "r",
    },
  ],
  qr: [
    { t: "traco", d: "M5 9V7a2 2 0 0 1 2-2h2M15 5h2a2 2 0 0 1 2 2v2M19 15v2a2 2 0 0 1-2 2h-2M9 19H7a2 2 0 0 1-2-2v-2" },
    { t: "traco", d: "M8 12h8", papel: "r" },
  ],
  dns: [
    { t: "cheio", d: "M6.5 4.5h11a1.75 1.75 0 0 1 1.75 1.75v2.75a1.75 1.75 0 0 1-1.75 1.75h-11A1.75 1.75 0 0 1 4.75 9V6.25A1.75 1.75 0 0 1 6.5 4.5Z" },
    { t: "cheio", d: "M6.5 13.25h11a1.75 1.75 0 0 1 1.75 1.75v2.75a1.75 1.75 0 0 1-1.75 1.75h-11a1.75 1.75 0 0 1-1.75-1.75V15a1.75 1.75 0 0 1 1.75-1.75Z", papel: "s" },
    { t: "circulo", x: 8.75, y: 7.625, r: 1.5, papel: "k" },
    { t: "circulo", x: 8.75, y: 16.375, r: 1.5, papel: "k" },
  ],
  // Assistente: a bot with a speech-bubble head, so it reads as «AI chat», not just «chat».
  assistente: [
    { t: "cheio", d: "M8.25 7.75h7.5a3.25 3.25 0 0 1 3.25 3.25v3.75a3.25 3.25 0 0 1-3.25 3.25h-5.5L6.5 20.25v-2.5A3.25 3.25 0 0 1 5 14.75V11a3.25 3.25 0 0 1 3.25-3.25Z" },
    { t: "circulo", x: 9.75, y: 12.9, r: 1.45, papel: "k" },
    { t: "circulo", x: 14.25, y: 12.9, r: 1.45, papel: "k" },
    { t: "traco", d: "M12 7.75V5.75", papel: "r" },
    { t: "circulo", x: 12, y: 4.5, r: 1.35, papel: "r" },
  ],
  // Protocolos: a handshake (lucide `handshake`, ISC), scaled by 0.7 into the live area.
  protocolos: [
    { t: "traco", d: "M11.3 15.5l1.4 1.4a.7 .7 0 1 0 2.1-2.1", w: 1.6 },
    { t: "traco", d: "M13.4 13.4l1.75 1.75a.7 .7 0 1 0 2.1-2.1l-2.716-2.716a2.1 2.1 0 0 0-2.968 0l-.616.616a.7 .7 0 1 1-2.1-2.1l1.967-1.967a4.053 4.053 0 0 1 4.942-.609l.329.196a1.4 1.4 0 0 0 .994.175L18.3 6.4", w: 1.6 },
    { t: "traco", d: "M18.3 5.7l.7 7.7h-1.4", w: 1.6 },
    { t: "traco", d: "M5.7 5.7L5 13.4l4.55 4.55a.7 .7 0 1 0 2.1-2.1", w: 1.6 },
    { t: "traco", d: "M5.7 6.4h5.6", w: 1.6 },
  ],
  monitor: [
    { t: "traco", d: "M4.75 13h2.75l2-5 3.5 9 2-5.5h1" },
    { t: "circulo", x: 18.25, y: 11.5, r: 1.9, papel: "r" },
  ],
  carta: [
    { t: "traco", d: "M4.75 7.25l4.5-2 5.5 2 4.5-2v11.5l-4.5 2-5.5-2-4.5 2Z" },
    { t: "traco", d: "M9.25 5.25v11.5M14.75 7.25v11.5", papel: "s" },
    { t: "circulo", x: 12, y: 11.5, r: 1.9, papel: "r" },
  ],
  // Comunicação: a megaphone (rounded horn, grip underneath) sending one wave.
  comunicacao: [
    {
      t: "cheio",
      d: "M6.25 9.5H8.5l5.6-3.5a1.1 1.1 0 0 1 1.65.95v10.1a1.1 1.1 0 0 1-1.65.95L8.5 14.5H6.25a1.5 1.5 0 0 1-1.5-1.5v-2a1.5 1.5 0 0 1 1.5-1.5Z",
    },
    { t: "traco", d: "M8 14.75l1 3.75", papel: "s" },
    { t: "traco", d: "M17.75 9.5a3.5 3.5 0 0 1 0 5", papel: "r" },
  ],
  // Recursos Humanos: a clipboard with a tick (tasks are the core of the app).
  rh: [
    { t: "traco", d: "M8 5.5h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z" },
    { t: "cheio", d: "M10 4.5h4a1 1 0 0 1 1 1V7a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1Z" },
    { t: "traco", d: "M9.5 13l1.75 1.75 3.25-3.25", papel: "r" },
  ],
  cartao: [
    { t: "traco", d: "M6.5 6.5h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z" },
    { t: "circulo", x: 9, y: 12, r: 2.1, papel: "r" },
    { t: "traco", d: "M13.25 10.5h3M13.25 13.5h3", papel: "s" },
  ],
};

/** Standalone SVG of an app icon; `mascaravel`: full-bleed square with the glyph in the safe zone (Android maskable), else the «folha» on transparent. */
export function svgIconeApp(app: MutualAppId, { mascaravel = false }: { mascaravel?: boolean | undefined } = {}): string {
  const cor = COR_MARCA_APP[app];
  const pinta = (papel: PapelGlifo | undefined) => (papel === "k" ? cor : "#ffffff");
  const opaco = (papel: PapelGlifo | undefined) => (papel === "s" ? ' opacity="0.72"' : "");
  const formas = GLIFOS_APPS[app]
    .map((f) => {
      const c = pinta(f.papel);
      const o = opaco(f.papel);
      if (f.t === "circulo") {
        return f.traco
          ? `<circle cx="${f.x}" cy="${f.y}" r="${f.r}" fill="none" stroke="${c}" stroke-width="2"${o}/>`
          : `<circle cx="${f.x}" cy="${f.y}" r="${f.r}" fill="${c}"${o}/>`;
      }
      return f.t === "traco"
        ? `<path d="${f.d}" fill="none" stroke="${c}" stroke-width="${f.w ?? 2}" stroke-linecap="round" stroke-linejoin="round"${o}/>`
        : `<path d="${f.d}" fill="${c}"${o}/>`;
    })
    .join("");
  const base = mascaravel ? `<rect width="24" height="24" fill="${cor}"/>` : `<path d="${BASE_ICONE}" fill="${cor}"/>`;
  const glifo = mascaravel ? `<g transform="translate(12 12) scale(0.78) translate(-12 -12)">${formas}</g>` : formas;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${base}${glifo}</svg>`;
}
