// Real time of Recursos Humanos in the browser, shared by the RH app and the widget of the other apps (foco.tsx). One tab per browser holds the stream (a Web Lock) and passes each signal
// on through the BroadcastChannel: over HTTP/1.1 a browser opens only 6 connections to the platform's one origin.
// `fetch` and not EventSource: it shows the status, so a 503 is tried again and a 401 is not.
// No React here.
import { CAMINHOS } from "./sso";

const URL_EVENTOS = `${CAMINHOS.rh}/api/eventos`;
const CANAL = "rh.tarefas";
const TRINCO = "rh.tempo-real";
/** A signal and the BroadcastChannel message of the same change arrive together: one refresh. */
const JUNTAR_MS = 200;
const ESPERA_MAX_MS = 60_000;
/** Opened later than this after the page: something may have changed meanwhile. */
const PAGINA_FRESCA_MS = 5_000;
const PARAR = new Set([401, 403]);

export type ResultadoLeitura = "parar" | "repetir";

export interface OpcoesLeitura {
  sinal: AbortSignal;
  aoAbrir: (contexto: string | null) => void;
  aoSinal: () => void;
  pedir?: typeof fetch | undefined;
}

/** Reads one connection to its end. `aoAbrir` runs only when the server accepted it. */
export const lerEventos = async ({
  sinal,
  aoAbrir,
  aoSinal,
  pedir = fetch,
}: OpcoesLeitura): Promise<ResultadoLeitura> => {
  try {
    const r = await pedir(URL_EVENTOS, {
      cache: "no-store",
      headers: { Accept: "text/event-stream" },
      signal: sinal,
    });
    if (PARAR.has(r.status)) return "parar";
    if (!r.ok || !r.body || !r.headers.get("content-type")?.startsWith("text/event-stream")) {
      await r.body?.cancel();
      return "repetir";
    }
    aoAbrir(r.headers.get("x-rh-contexto"));
    const leitor = r.body.pipeThrough(new TextDecoderStream()).getReader();
    let resto = "";
    for (;;) {
      const { done, value } = await leitor.read();
      if (done) return "repetir";
      const blocos = (resto + value).split("\n\n");
      resto = blocos.pop() ?? "";
      // Comments (`: vivo`) are not signals.
      if (blocos.some((b) => b.startsWith("data:"))) aoSinal();
    }
  } catch {
    return "repetir";
  }
};

/** 1 s, 2 s, 4 s… up to a minute, spread so that a deploy does not bring every browser back at once. */
export const esperaMs = (falhas: number, acaso = Math.random()): number =>
  Math.round(Math.min(1000 * 2 ** falhas, ESPERA_MAX_MS) * (0.5 + acaso / 2));

const esperar = (ms: number, sinal: AbortSignal): Promise<void> =>
  new Promise((resolver) => {
    // Already closed: give the lock to the next tab at once.
    if (sinal.aborted) return resolver();
    const fim = () => {
      clearTimeout(t);
      sinal.removeEventListener("abort", fim);
      resolver();
    };
    const t = setTimeout(fim, ms);
    sinal.addEventListener("abort", fim, { once: true });
  });

export interface TempoReal {
  /** This tab changed something: tell the others. */
  avisar: () => void;
  /** The organisation and account the server answers for now; the stream reopens if it was opened for another. */
  contexto: (atual: string) => void;
  fechar: () => void;
}

type Mensagem = { tipo: "mudou" } | { tipo: "contexto"; contexto: string };

/** `aoMudar`: something the person sees has changed; read it again. */
export const ligarTempoReal = (aoMudar: () => void): TempoReal => {
  const inicio = Date.now();
  const fim = new AbortController();
  const canal = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(CANAL);
  /** Only in the tab that holds the stream. */
  let ligacao: { contexto: string | null; controlo: AbortController } | null = null;
  let marcado: ReturnType<typeof setTimeout> | null = null;

  const mudou = () => {
    marcado ??= setTimeout(() => {
      marcado = null;
      aoMudar();
    }, JUNTAR_MS);
  };
  const enviar = (m: Mensagem) => canal?.postMessage(m);
  const verContexto = (atual: string) => {
    if (ligacao?.contexto && ligacao.contexto !== atual) ligacao.controlo.abort();
  };

  canal?.addEventListener("message", (e: MessageEvent<Mensagem | string>) => {
    // A tab still on the previous version sends the text «mudou».
    if (typeof e.data === "object" && e.data.tipo === "contexto") verContexto(e.data.contexto);
    else mudou();
  });

  const manter = async () => {
    let falhas = 0;
    while (!fim.signal.aborted) {
      const atual = { contexto: null as string | null, controlo: new AbortController() };
      ligacao = atual;
      const resultado = await lerEventos({
        aoAbrir: (contexto) => {
          atual.contexto = contexto;
          falhas = 0;
          if (Date.now() - inicio > PAGINA_FRESCA_MS) {
            mudou();
            enviar({ tipo: "mudou" });
          }
        },
        aoSinal: () => {
          mudou();
          enviar({ tipo: "mudou" });
        },
        sinal: AbortSignal.any([fim.signal, atual.controlo.signal]),
      });
      ligacao = null;
      // The lock goes too: after a new login, another tab can take over.
      if (resultado === "parar") return;
      if (!atual.controlo.signal.aborted) await esperar(esperaMs(falhas++), fim.signal);
    }
  };
  // Without Web Locks (an old browser) the screens still refresh on their own timer.
  if (navigator.locks) {
    navigator.locks.request(TRINCO, { signal: fim.signal }, manter).catch(() => {});
  }

  return {
    avisar: () => enviar({ tipo: "mudou" }),
    contexto: (atual) => {
      verContexto(atual);
      enviar({ contexto: atual, tipo: "contexto" });
    },
    fechar: () => {
      fim.abort();
      if (marcado) clearTimeout(marcado);
      canal?.close();
    },
  };
};
