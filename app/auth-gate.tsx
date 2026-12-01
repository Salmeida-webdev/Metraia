"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Eye, EyeOff, LockKeyhole, ShieldCheck, Sparkles, Target, Users, Workflow } from "lucide-react";
import WorkspaceApp from "./workspace-app";
import { demoProfiles, profileRoleLabels } from "./demo-profiles";

type Actor = typeof demoProfiles[number];

export default function AuthGate() {
  const [actor, setActor] = useState<Actor | null>(null);
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    let alive = true;
    fetch("/api/auth/session", { cache: "no-store", credentials: "same-origin" })
      .then(async (response) => response.ok ? (await response.json()).actor as Actor : null)
      .then((current) => { if (alive) setActor(current); })
      .catch(() => { if (alive) setActor(null); })
      .finally(() => { if (alive) setChecking(false); });
    return () => { alive = false; };
  }, []);

  if (checking) return <main className="loading-screen"><Image className="loader-logo" src="/metraia-logo-aprovada-transparente.png" alt="Metraia" width={180} height={60} priority /><p>Preparando seu acesso…</p></main>;
  if (actor) return <WorkspaceApp onSignOut={() => setActor(null)} />;
  return <ProfileLogin onAuthenticated={setActor} />;
}

function ProfileLogin({ onAuthenticated }: { onAuthenticated: (actor: Actor) => void }) {
  const [selected, setSelected] = useState<Actor | null>(null);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!selected) { setError("Escolha um perfil para continuar."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/auth/login", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: selected.email, password }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Não foi possível entrar.");
      const session = await fetch("/api/auth/session", { cache: "no-store", credentials: "same-origin" });
      if (!session.ok) throw new Error("A sessão foi criada, mas não pôde ser confirmada.");
      const current = await session.json() as { actor: Actor };
      onAuthenticated(current.actor);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível entrar. Tente novamente.");
    } finally { setBusy(false); }
  };

  return <main className="access-screen">
    <header className="access-header"><Image className="access-logo" src="/metraia-logo-aprovada-transparente.png" alt="Metraia" width={180} height={60} priority /><div className="access-header-note"><span className="access-lock"><LockKeyhole size={15} /></span><span><strong>ACESSO AO ESPAÇO</strong><small>Entre com seu perfil de trabalho</small></span></div></header>
    <div className="access-layout">
      <section className="access-story" aria-label="Sobre a Metraia">
        <div className="access-story-copy"><span className="access-kicker"><Sparkles size={15} /> PROJETOS EM MOVIMENTO</span><h1>O trabalho avança.<br /><em>Todo mundo no fluxo.</em></h1><p>Um espaço para transformar prioridades em entregas, com cada pessoa no fluxo certo.</p></div>
        <div className="access-flow" aria-label="Fluxo de trabalho: planejar, acompanhar e entregar"><div className="flow-line"/><div className="flow-step flow-plan"><span><Target size={19} /></span><strong>Planejar</strong></div><div className="flow-step flow-team"><span><Users size={19} /></span><strong>Colaborar</strong></div><div className="flow-step flow-deliver"><span><Workflow size={19} /></span><strong>Entregar</strong></div></div>
        <div className="access-story-foot"><span>PROJETOS</span><i/><span>PESSOAS</span><i/><span>RESULTADOS</span></div>
      </section>
      <section className="access-panel" aria-labelledby="access-title">
        <div className="access-panel-heading"><div><span className="access-panel-kicker">BEM-VINDO À METRAIA</span><h2 id="access-title">Escolha seu perfil</h2><p>Ao selecionar uma pessoa, o e-mail é preenchido para você.</p></div><span className="access-profile-count">6 perfis</span></div>
        <div className="access-profile-grid" role="group" aria-label="Perfis de acesso">
          {demoProfiles.map((profile) => <button key={profile.id} type="button" className={`access-profile ${selected?.id === profile.id ? "is-selected" : ""}`} onClick={() => { setSelected(profile); setError(""); }} aria-pressed={selected?.id === profile.id}>
            <span className="access-avatar">{profile.initials}</span><span className="access-profile-text"><strong>{profile.name}</strong><small>{profileRoleLabels[profile.role]}</small></span><span className="access-selected-mark" aria-hidden="true">✓</span>
          </button>)}
        </div>
        <form className="access-form" onSubmit={submit}>
          <div className="access-fields"><label className="access-field"><span>E-MAIL DO PERFIL</span><input id="profile-email" type="email" value={selected?.email ?? ""} placeholder="Selecione um perfil acima" readOnly aria-readonly="true" autoComplete="username" /></label>
            <label className="access-field access-password-field"><span>SENHA</span><div className="access-password-wrap"><LockKeyhole size={17} /><input id="profile-password" type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Digite sua senha" autoComplete="current-password" required /><button type="button" className="access-password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
          </div>
          {error && <p className="access-error" role="alert">{error}</p>}
          <button className="access-submit" type="submit" disabled={busy || !selected}><span>{busy ? "Validando acesso…" : "Entrar no espaço de trabalho"}</span><LockKeyhole size={18} /></button>
        </form>
        <div className="access-security"><ShieldCheck size={16} /><span>Seu perfil define o nível de acesso e as ações disponíveis.</span></div>
      </section>
    </div>
    <footer className="access-footer"><span>Desenvolvido por LMX Soluções Digitais/Segundo Almeida</span><span className="access-demo-note">Nota: ambiente de demonstração com dados fictícios.</span></footer>
  </main>;
}
