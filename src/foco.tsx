"use client";

// The person's task in progress and what is left for today, from Recursos Humanos, in the bar of every other app.
// `AppShell` mounts it; an app only imports this file for `ligarTempoReal` (the RH app itself).
import { useEffect, useState } from "react";
import { cx } from "./cx";
import { ligarFoco, textosDoFoco, type Foco } from "./foco-dados";
import { GlifoApp } from "./icone-app";
import { CAMINHOS } from "./sso";

export { lerFoco, ligarFoco, textosDoFoco, type Foco } from "./foco-dados";
export { ligarTempoReal, type TempoReal } from "./tempo-real";

/** `null` while there is nothing to show: no answer yet, no session, no access, or Recursos Humanos unavailable. */
export function useFocoRh(ativo: boolean): Foco | null {
  const [foco, setFoco] = useState<Foco | null>(null);
  useEffect(() => {
    if (!ativo) return;
    const fechar = ligarFoco(setFoco);
    return () => {
      fechar();
      setFoco(null);
    };
  }, [ativo]);
  return ativo ? foco : null;
}

export interface FocoRhProps {
  foco: Foco | null;
  /** Always the whole text (the drawer); otherwise it shortens with the window. */
  completa?: boolean | undefined;
  className?: string | undefined;
}

export function FocoRh({ foco, completa = false, className }: FocoRhProps) {
  const t = foco && textosDoFoco(foco);
  if (!t) return null;
  const partes = (
    <>
      {t.emCurso && <span className={completa ? undefined : "m-foco-longo"}>{t.emCurso}</span>}
      {t.conta && (
        <span className={cx("m-foco-conta", !completa && "m-foco-longo")}>
          {t.emCurso && "· "}
          {t.conta}
        </span>
      )}
    </>
  );
  return (
    <a
      href={`${CAMINHOS.rh}/tarefas`}
      data-shell="tarefas"
      aria-label={t.completo}
      className={cx("m-barra-util m-foco", completa && "m-foco-inteira", className)}
    >
      <GlifoApp app="rh" />
      {partes}
      {!completa && (
        <>
          <span className="m-foco-medio">{t.conta ?? "Em curso"}</span>
          {t.conta && <span className="m-foco-curto">{t.numero}</span>}
        </>
      )}
    </a>
  );
}
