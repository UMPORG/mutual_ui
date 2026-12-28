// Reads the person's own task in progress from Recursos Humanos, for the widget of the other apps (foco.tsx).
// The text goes only from the RH app to the person's browser: never report, store or send it anywhere else.
import { CAMINHOS } from "./sso";
import { ligarTempoReal, type TempoReal } from "./tempo-real";

export interface Foco {
  /** `texto` is null when the person hides it in the other apps (Recursos Humanos › Preferências). */
  emCurso: { texto: string | null } | null;
  /** Due today or late. */
  porConcluir: number;
}

const CADA_MS = 5 * 60_000;
const LIMITE_MS = 10_000;

const numero = (v: unknown): number => (typeof v === "number" && Number.isInteger(v) && v > 0 ? v : 0);

/** The answer of `GET /rh/api/foco`; null when it is not one. */
export function lerFoco(corpo: unknown): { foco: Foco; contexto: string | null } | null {
  const d = (corpo as { data?: unknown } | null | undefined)?.data;
  if (typeof d !== "object" || d === null) return null;
  const { emCurso, porConcluirHoje, atrasadas, contexto } = d as Record<string, unknown>;
  if (typeof porConcluirHoje !== "number" || typeof atrasadas !== "number") return null;
  const texto = (emCurso as { texto?: unknown } | null | undefined)?.texto;
  return {
    contexto: typeof contexto === "string" ? contexto : null,
    foco: {
      emCurso: emCurso ? { texto: typeof texto === "string" && texto !== "" ? texto : null } : null,
      porConcluir: numero(porConcluirHoje) + numero(atrasadas),
    },
  };
}

/** What the widget says; null when nothing is in progress and nothing is left. */
export function textosDoFoco(f: Foco): { emCurso: string | null; conta: string | null; numero: number; completo: string } | null {
  const emCurso = f.emCurso ? (f.emCurso.texto ? `Em curso: ${f.emCurso.texto}` : "Tarefa em curso") : null;
  const conta = f.porConcluir > 0 ? `${f.porConcluir} por concluir` : null;
  if (!emCurso && !conta) return null;
  return { completo: [emCurso, conta].filter(Boolean).join(" · "), conta, emCurso, numero: f.porConcluir };
}

/** The person's day, not the server's: `AAAA-MM-DD`. */
function hojeLocal(): string {
  const d = new Date();
  const dois = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

/**
 * Keeps `aoMudar` up to date: on each signal, when the window gains focus and every 5 minutes, only while the tab is
 * visible. Any failure hides the widget without a message; the event stream opens only after a good answer, so an app
 * never keeps knocking on a Recursos Humanos that is closed. Returns the function that stops it.
 */
export function ligarFoco(aoMudar: (foco: Foco | null) => void): () => void {
  const fim = new AbortController();
  let semAcesso = false;
  let aLer = false;
  let outraVez = false;
  let tempoReal: TempoReal | null = null;

  const esconder = () => {
    tempoReal?.fechar();
    tempoReal = null;
    aoMudar(null);
  };

  const pedir = async () => {
    try {
      const r = await fetch(`${CAMINHOS.rh}/api/foco?para=widget&hoje=${hojeLocal()}`, {
        cache: "no-store",
        headers: { Accept: "application/json" },
        signal: AbortSignal.any([fim.signal, AbortSignal.timeout(LIMITE_MS)]),
      });
      // A profile without Tarefas: nothing changes until the next page load.
      if (r.status === 403) semAcesso = true;
      return r.ok ? lerFoco(await r.json()) : null;
    } catch {
      return null;
    }
  };

  const ler = async (porSinal: boolean) => {
    if (semAcesso || fim.signal.aborted || document.visibilityState !== "visible") return;
    if (aLer) {
      // The change may be later than the answer on its way.
      outraVez ||= porSinal;
      return;
    }
    aLer = true;
    const lido = await pedir();
    aLer = false;
    if (fim.signal.aborted) return;
    if (lido) {
      tempoReal ??= ligarTempoReal(() => void ler(true));
      if (lido.contexto) tempoReal.contexto(lido.contexto);
      aoMudar(lido.foco);
    } else esconder();
    if (outraVez) {
      outraVez = false;
      void ler(true);
    }
  };

  const atualizar = () => void ler(false);
  const relogio = setInterval(atualizar, CADA_MS);
  window.addEventListener("focus", atualizar, { signal: fim.signal });
  document.addEventListener("visibilitychange", atualizar, { signal: fim.signal });
  atualizar();

  return () => {
    clearInterval(relogio);
    fim.abort();
    tempoReal?.fechar();
    tempoReal = null;
  };
}
