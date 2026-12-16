"use client";

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";

export function SupportForm() {
  const { user } = useAuth();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!subject.trim() || !message.trim()) {
      setError("Completa el asunto y el mensaje.");
      return;
    }
    setSending(true);
    try {
      const payload = await apiFetch("/support-messages", {
        method: "POST",
        body: JSON.stringify({
          subject: subject.trim(),
          message: message.trim(),
        }),
      });
      setSuccess(
        payload.message ||
          "Mensaje enviado. El equipo de soporte lo revisará y te responderá por correo.",
      );
      setSubject("");
      setMessage("");
    } catch (sendError) {
      setError(
        sendError.message || "No se pudo enviar el mensaje. Intenta de nuevo.",
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="mt-5 rounded-[28px] bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent-tint text-accent">
          <Send className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-display text-2xl tracking-[-0.03em] text-ink">
            Enviar mensaje a soporte
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            Cuéntanos qué necesitas y el equipo de comidasTop te atenderá desde
            el panel de administración. Te responderemos al correo de tu cuenta.
          </p>
        </div>
      </div>

      {user ? (
        <p className="mt-4 rounded-2xl bg-soft px-4 py-2.5 text-xs text-muted">
          Enviando como <strong className="text-ink">{user.name}</strong> ·{" "}
          {user.email}
        </p>
      ) : null}

      <form onSubmit={submit} className="mt-4 space-y-4">
        <label className="block text-sm font-semibold text-ink">
          Asunto
          <input
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            maxLength={160}
            placeholder="Ej. No puedo generar códigos de entrega"
            className="mt-1.5 w-full rounded-2xl border border-line bg-soft px-4 py-3 text-sm font-normal text-ink outline-none transition placeholder:text-muted focus:border-accent/60 focus:bg-white"
          />
        </label>
        <label className="block text-sm font-semibold text-ink">
          Mensaje
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            maxLength={4000}
            rows={5}
            placeholder="Describe lo que sucede, qué necesitas y cualquier detalle útil."
            className="mt-1.5 w-full resize-y rounded-2xl border border-line bg-soft px-4 py-3 text-sm font-normal leading-6 text-ink outline-none transition placeholder:text-muted focus:border-accent/60 focus:bg-white"
          />
        </label>

        {error ? (
          <p className="rounded-2xl bg-accent-tint p-3 text-sm font-semibold text-accent">
            {error}
          </p>
        ) : null}
        {success ? (
          <p className="flex items-start gap-2 rounded-2xl bg-green-tint p-3 text-sm font-semibold leading-6 text-open">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {success}
          </p>
        ) : null}

        <Button
          type="submit"
          disabled={sending || !subject.trim() || !message.trim()}
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          {sending ? "Enviando…" : "Enviar mensaje"}
        </Button>
      </form>
    </section>
  );
}
