// The Recursos Humanos widget: the shared event stream (one tab per browser) and when the widget shows or hides.
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { FocoRh } from "../src/foco.tsx";
import { lerFoco, ligarFoco, textosDoFoco, type Foco } from "../src/foco-dados.ts";
import { esperaMs, lerEventos, ligarTempoReal } from "../src/tempo-real.ts";

const resposta = (emCurso: unknown, porConcluirHoje = 2, atrasadas = 1) =>
  Response.json({ data: { atrasadas, contexto: "org:ana", emCurso, porConcluirHoje }, success: true });

/** An open stream; `enviar` writes to it. */
const criarFluxo = (contexto = "org:ana") => {
  let c: ReadableStreamDefaultController<Uint8Array> | undefined;
  const corpo = new ReadableStream<Uint8Array>({ start: (x) => void (c = x) });
  return {
    enviar: (t: string) => c?.enqueue(new TextEncoder().encode(t)),
    resposta: new Response(corpo, { headers: { "content-type": "text/event-stream", "x-rh-contexto": contexto } }),
  };
};
const SINAL = 'data: {"tipo":"tarefas"}\n\n';

/** Web Locks as in a browser: one holder, the others wait. */
const criarTrincos = () => {
  let fila = Promise.resolve();
  return {
    request: (_nome: string, { signal }: { signal: AbortSignal }, fn: () => Promise<void>) => {
      const vez = fila.then(() => (signal.aborted ? undefined : fn()));
      fila = vez.then(
        () => undefined,
        () => undefined,
      );
      return vez;
    },
  };
};

let documento: EventTarget & { visibilityState: string };
let janela: EventTarget;
let foco: () => Response | Promise<Response>;
let eventos: (sinal: AbortSignal) => Response | Promise<Response>;
let pedidos: string[];
const fechar: (() => void)[] = [];

beforeEach(() => {
  documento = Object.assign(new EventTarget(), { visibilityState: "visible" });
  janela = new EventTarget();
  pedidos = [];
  foco = () => resposta({ texto: "Rever as contas" });
  eventos = () => criarFluxo().resposta;
  vi.stubGlobal("document", documento);
  vi.stubGlobal("window", janela);
  vi.stubGlobal("navigator", { locks: criarTrincos() });
  vi.stubGlobal("fetch", (url: string, o: RequestInit) => {
    pedidos.push(url);
    return Promise.resolve(url.startsWith("/rh/api/eventos") ? eventos(o.signal as AbortSignal) : foco());
  });
});
afterEach(() => {
  for (const f of fechar.splice(0)) f();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const contar = (caminho: string) => pedidos.filter((p) => p.startsWith(`/rh/api/${caminho}`)).length;
const passar = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const ligar = () => {
  const vistos: (Foco | null)[] = [];
  fechar.push(ligarFoco((f) => vistos.push(f)));
  return vistos;
};

describe("a ligação dos eventos", () => {
  const ler = async (r: Response | Error) => {
    const visto = { abriu: [] as (string | null)[], sinais: 0 };
    const resultado = await lerEventos({
      aoAbrir: (c) => visto.abriu.push(c),
      aoSinal: () => visto.sinais++,
      pedir: () => (r instanceof Error ? Promise.reject(r) : Promise.resolve(r)),
      sinal: new AbortController().signal,
    });
    return { ...visto, resultado };
  };

  test("lê os sinais mesmo partidos ao meio e ignora os comentários", async () => {
    const corpo = new ReadableStream<Uint8Array>({
      start: (c) => {
        for (const p of [": ligado\n\nda", 'ta: {"tipo":"tarefas"}\n', "\n: vivo\n\n"]) c.enqueue(new TextEncoder().encode(p));
        c.close();
      },
    });
    const r = new Response(corpo, { headers: { "content-type": "text/event-stream; charset=utf-8", "x-rh-contexto": "o:u" } });
    expect(await ler(r)).toEqual({ abriu: ["o:u"], resultado: "repetir", sinais: 1 });
  });

  test("repete um 503, um 502 do proxy e a falta de rede; pára com 401 e 403", async () => {
    for (const status of [429, 502, 503]) expect((await ler(new Response("x", { status }))).resultado).toBe("repetir");
    expect(await ler(new Response("<html>"))).toMatchObject({ abriu: [], resultado: "repetir" });
    expect((await ler(new TypeError("rede"))).resultado).toBe("repetir");
    for (const status of [401, 403]) expect((await ler(new Response("x", { status }))).resultado).toBe("parar");
  });

  test("a espera cresce até um minuto", () => {
    expect([0, 1, 2, 10].map((n) => esperaMs(n, 1))).toEqual([1000, 2000, 4000, 60_000]);
    expect(esperaMs(0, 0)).toBe(500);
  });

  test("só um separador fica ligado; os outros recebem o sinal por ele, e um deles toma o lugar quando fecha", async () => {
    const fluxos: ReturnType<typeof criarFluxo>[] = [];
    eventos = (sinal) => {
      const f = criarFluxo();
      fluxos.push(f);
      // As in a browser: aborting the request ends the body.
      sinal.addEventListener("abort", () => f.resposta.body?.cancel().catch(() => {}));
      return new Response(f.resposta.body?.pipeThrough(new TransformStream(), { signal: sinal }) ?? null, { headers: f.resposta.headers });
    };
    const mudou = [vi.fn(), vi.fn()];
    const separadores = mudou.map((m) => ligarTempoReal(m));
    fechar.push(() => separadores[1]?.fechar());
    await passar();
    expect(fluxos).toHaveLength(1);
    fluxos[0]?.enviar(SINAL);
    await passar(300);
    expect(mudou.map((m) => m.mock.calls.length)).toEqual([1, 1]);
    separadores[0]?.fechar();
    await passar();
    expect(fluxos).toHaveLength(2);
  });
});

describe("o widget", () => {
  test("mostra a tarefa e volta a ler com um sinal", async () => {
    const f = criarFluxo();
    eventos = () => f.resposta;
    const vistos = ligar();
    await passar();
    expect(vistos).toEqual([{ emCurso: { texto: "Rever as contas" }, porConcluir: 3 }]);
    expect(pedidos[0]).toMatch(/^\/rh\/api\/foco\?para=widget&hoje=\d{4}-\d{2}-\d{2}$/);
    foco = () => resposta(null, 1, 0);
    f.enviar(SINAL);
    await passar(300);
    expect(vistos.at(-1)).toEqual({ emCurso: null, porConcluir: 1 });
  });

  test("401, 403, 503, falta de rede ou uma página no lugar da resposta: esconde-se e não abre a ligação", async () => {
    const falhas: (() => Response | Promise<Response>)[] = [
      ...[401, 403, 404, 503].map((status) => () => Response.json({ success: false }, { status })),
      () => Promise.reject(new TypeError("rede")),
      () => new Response("<html>"),
    ];
    for (const falha of falhas) {
      foco = falha;
      const vistos = ligar();
      await passar();
      expect(vistos).toEqual([null]);
    }
    expect(contar("eventos")).toBe(0);
  });

  test("esconde-se quando deixa de haver resposta e volta com o foco da janela; com 403 não insiste", async () => {
    const vistos = ligar();
    await passar();
    foco = () => new Response("x", { status: 503 });
    janela.dispatchEvent(new Event("focus"));
    await passar();
    expect(vistos.at(-1)).toBeNull();
    foco = () => resposta(null);
    janela.dispatchEvent(new Event("focus"));
    await passar();
    expect(vistos.at(-1)).toEqual({ emCurso: null, porConcluir: 3 });
    foco = () => new Response("x", { status: 403 });
    janela.dispatchEvent(new Event("focus"));
    await passar();
    const antes = contar("foco");
    janela.dispatchEvent(new Event("focus"));
    await passar();
    expect([vistos.at(-1), contar("foco")]).toEqual([null, antes]);
  });

  test("de 5 em 5 minutos, só com o separador visível", async () => {
    vi.useFakeTimers();
    documento.visibilityState = "hidden";
    ligar();
    await vi.advanceTimersByTimeAsync(11 * 60_000);
    expect(contar("foco")).toBe(0);
    documento.visibilityState = "visible";
    documento.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(10);
    expect(contar("foco")).toBe(1);
    await vi.advanceTimersByTimeAsync(5 * 60_000);
    expect(contar("foco")).toBe(2);
  });

  test("o que diz: com texto, com o texto escondido, só a contagem, nada", () => {
    const html = (f: Foco | null) => renderToStaticMarkup(createElement(FocoRh, { foco: f }));
    expect(html({ emCurso: { texto: "Atas" }, porConcluir: 3 })).toMatch(/href="\/rh\/tarefas".*aria-label="Em curso: Atas · 3 por concluir"/);
    expect(textosDoFoco({ emCurso: { texto: null }, porConcluir: 0 })?.completo).toBe("Tarefa em curso");
    expect(textosDoFoco({ emCurso: null, porConcluir: 1 })?.completo).toBe("1 por concluir");
    expect(html({ emCurso: null, porConcluir: 0 })).toBe("");
    expect(html(null)).toBe("");
    expect(lerFoco({ data: { atrasadas: 0, emCurso: { texto: null }, porConcluirHoje: 0 } })?.foco).toEqual({
      emCurso: { texto: null },
      porConcluir: 0,
    });
    expect(lerFoco({ data: {} })).toBeNull();
  });

  test("o AppShell liga-o só fora da RH e quando a RH está disponível", () => {
    const shell = readFileSync(new URL("../src/shell.tsx", import.meta.url), "utf8");
    expect(shell).toContain('useFocoRh(app !== "rh" && apps !== undefined && apps.includes("rh"))');
  });
});
