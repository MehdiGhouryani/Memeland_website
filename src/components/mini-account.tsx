"use client";

import { openSupport, supportHandle, supportUrl } from "@/lib/support";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { localizePathname, type SupportedLocale } from "@/lib/i18n/locales";
import type { MiniMessages } from "@/lib/i18n/messages";

type Profile = {
  id: string; name: string; admin: boolean; vip: boolean; botVip: boolean;
  days: number | null; until: string | null; expires: number;
};

class SessionEnded extends Error {}

async function request(action: string, tab: string, launch?: string): Promise<Profile> {
  const result = await fetch("/api/mini", {
    signal: AbortSignal.timeout(10000), method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, tab, launch }),
  });
  if (result.status === 401 || result.status === 403) throw new SessionEnded();
  if (!result.ok) throw new Error("Mini App unavailable");
  return result.json();
}

// A launch may be consumed only once, including during React development remounts.
let pending: Promise<Profile> | undefined;
function loadProfile() {
  const launch = new URLSearchParams(location.hash.slice(1)).get("tgWebAppData");
  if (launch) {
    history.replaceState(history.state, "", location.pathname + location.search);
    const tab = crypto.randomUUID();
    sessionStorage.setItem("ml-tab", tab);
    pending = request("start", tab, launch).then(async (profile) => {
      const workspace = new URLSearchParams(location.search).get("workspace");
      if (profile.admin && workspace && /^(calls|members|new|call-[a-z0-9]{20,40}|submission-[a-z0-9]{20,40})$/.test(workspace)) {
        await request("admin", tab);
        const destination = workspace.startsWith("submission-")
          ? "/admin/calls/new?submission=" + workspace.slice(11)
          : workspace.startsWith("call-") ? "/admin/calls/" + workspace.slice(5)
          : workspace === "new" ? "/admin/calls/new" : "/admin/" + workspace;
        location.replace(destination);
      }
      // The first document was rendered before the HttpOnly cookie existed.
      if (/^\/(en\/)?(market|calls|member)(\/|$)/.test(location.pathname)) {
        location.reload();
      }
      return profile;
    }).finally(() => { pending = undefined; });
  }
  const tab = sessionStorage.getItem("ml-tab");
  return pending ?? (tab ? request("profile", tab) : null);
}

export function MiniAccount({ labels, locale }: { labels: MiniMessages; locale: SupportedLocale }) {
  const router = useRouter();
  const refreshProfile = useRef<() => void>(() => {});
  const dialog = useRef<HTMLDialogElement>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [ended, setEnded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let current = true;
    let timer: number;
    let generation = 0;
    function refresh() {
      if (document.hidden) return;
      const attempt = ++generation;
      loadProfile()?.then((data) => {
        if (!current || generation !== attempt) return;
        setEnded(false);
        setFailed(false);
        setProfile(data);
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          setEnded(true);
          setProfile(null);
          setFailed(true);
        }, Math.max(0, data.expires * 1000 - Date.now()));
      }).catch((error) => {
        if (current && generation === attempt) { setEnded(error instanceof SessionEnded); setFailed(true); setProfile(null); }
      });
    }
    refresh();
    window.addEventListener("pageshow", refresh);
    refreshProfile.current = refresh;
    document.addEventListener("visibilitychange", refresh);
    return () => {
      current = false;
      window.clearTimeout(timer);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  async function openPanel() {
    setBusy(true);
    try {
      await request("admin", sessionStorage.getItem("ml-tab") || "");
      router.push("/admin");
    } catch {
      setProfile(null);
      setFailed(true);
      setBusy(false);
    }
  }

  if (failed) return <div className="mini-bar" role="status">
    {ended ? labels.retry : <button type="button" title={labels.retry} onClick={() => refreshProfile.current()}>{labels.refresh}</button>}
  </div>;
  if (!profile) return null;
  return <div className="mini-bar">
    <button className="mini-user" aria-haspopup="dialog" onClick={() => { setCopied(false); dialog.current?.showModal(); refreshProfile.current(); }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>
      </svg>
      <bdi>{profile.name}</bdi>
      {profile.vip && <strong>Alpha Plus</strong>}
    </button>
    <dialog ref={dialog} className="mini-card" aria-labelledby="mini-name">
      <form method="dialog"><button aria-label={labels.close}>×</button></form>
      <h2 id="mini-name"><bdi>{profile.name}</bdi></h2>
      <p>{labels.telegram} · <bdi>{profile.id}</bdi></p>
      <p>{labels.membership} · <strong>{profile.vip ? "Alpha Plus (VIP)" : labels.standard}</strong></p>
      {profile.vip && <p>{profile.until && profile.days !== null
        ? <>{profile.days + labels.days} · <time dateTime={profile.until}>{new Date(profile.until).toLocaleDateString(locale)}</time></>
        : labels.forever}</p>}
      {profile.vip && <a className="mini-action" href={localizePathname("/market", locale) + "?channel=ALPHA_PLUS"}>{labels.market}</a>}
      {!profile.vip && profile.botVip && <p>{labels.botVip}</p>}
      {!profile.vip && <>
        <a className="mini-action" href={supportUrl} rel="noreferrer" onClick={(event) => {
          if (openSupport(window)) event.preventDefault();
        }}>{profile.botVip ? labels.resolve : labels.support}</a>
        <div className="mini-contact">
          <bdi dir="ltr">{supportHandle}</bdi>
          <button type="button" aria-live="polite" onClick={async () => {
            try { await navigator.clipboard.writeText(supportHandle); setCopied(true); }
            catch {
              const handle = dialog.current?.querySelector(".mini-contact bdi");
              if (handle) window.getSelection()?.selectAllChildren(handle);
            }
          }}>{copied ? labels.copied : labels.copy}</button>
        </div>
      </>}
    </dialog>
    {profile.admin && createPortal(<button className="mini-action mini-panel" disabled={busy} onClick={openPanel}>
      {busy ? "…" : labels.panel}
    </button>, document.body)}
  </div>;
}
