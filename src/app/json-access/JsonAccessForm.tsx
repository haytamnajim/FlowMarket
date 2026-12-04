"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";

export default function JsonAccessForm() {
  const params = useSearchParams();
  const slug = params.get("slug") || "";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [reason, setReason] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setMessage("");
    try {
      const res = await fetch("/api/json-access/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, name, email, company, reason }),
      });
      if (!res.ok) {
        setStatus("error");
        setMessage("Demande impossible. Vérifie ton email et réessaie.");
        return;
      }
      setStatus("ok");
      setMessage("Demande envoyée. Un administrateur doit l'approuver avant l'accès au JSON sanitisé.");
    } catch {
      setStatus("error");
      setMessage("Erreur réseau. Réessaie.");
    }
  }

  return (
    <main className="mx-auto max-w-xl px-4 py-12">
      <h1 className="text-2xl font-bold">Demander l'accès au JSON n8n</h1>
      <p className="mt-3 text-sm opacity-80">
        Le JSON n8n brut contient des secrets. Accès bloqué par défaut : tu dois d'abord demander l'accès.
        Après approbation d'un administrateur, tu pourras obtenir une version <strong>sanitisée</strong>
        (sans secrets) ; le brut reste privé et non publié.
      </p>

      {slug ? <p className="mt-3 text-sm">Workflow : <code>{slug}</code></p> : null}

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <input type="hidden" name="slug" value={slug} />
        <label className="block text-sm">
          Nom
          <input className="mt-1 w-full rounded border border-white/20 bg-transparent p-2" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="block text-sm">
          Email <span className="opacity-70">(requis)</span>
          <input type="email" required className="mt-1 w-full rounded border border-white/20 bg-transparent p-2" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block text-sm">
          Organisation
          <input className="mt-1 w-full rounded border border-white/20 bg-transparent p-2" value={company} onChange={(e) => setCompany(e.target.value)} />
        </label>
        <label className="block text-sm">
          Raison / usage prévu
          <textarea className="mt-1 w-full rounded border border-white/20 bg-transparent p-2" rows={4} value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
        <button type="submit" disabled={status === "sending"} className="rounded bg-indigo-600 px-4 py-2 text-white disabled:opacity-50">
          {status === "sending" ? "Envoi…" : "Demander l'accès"}
        </button>
      </form>

      {message ? <p className="mt-4 text-sm" role="status">{message}</p> : null}

      <p className="mt-6 text-xs opacity-60">Copier le JSON est impossible sans approbation.</p>
    </main>
  );
}
