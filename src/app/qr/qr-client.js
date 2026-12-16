"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import useSWR from "swr";
import {
  Check,
  Copy,
  Download,
  KeyRound,
  Printer,
  QrCode,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import { Button, Field, Pill } from "@/components/ui";
import { useBusiness } from "@/components/business-provider";
import { apiFetch } from "@/lib/api";

const CLIENT_URL =
  process.env.NEXT_PUBLIC_CLIENT_URL || "http://localhost:3000";

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("es-VE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function codeStatusLabel(status) {
  if (status === "active") return "Activo";
  if (status === "used") return "Usado";
  if (status === "expired") return "Vencido";
  if (status === "revoked") return "Revocado";
  return status || "—";
}

function codeStatusTone(status) {
  if (status === "active") return "open";
  if (status === "used") return "beige";
  if (status === "expired") return "red";
  return "beige";
}

async function copyText(value) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
}

export default function QrClient() {
  const { business, ready } = useBusiness();
  const [version, setVersion] = useState(0);
  const [qr, setQr] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [validityHours, setValidityHours] = useState("24");
  const [maxUses, setMaxUses] = useState("1");
  const [generating, setGenerating] = useState(false);
  const [codeError, setCodeError] = useState("");
  const [codeMessage, setCodeMessage] = useState("");
  const [generatedCode, setGeneratedCode] = useState(null);
  const [copied, setCopied] = useState("");
  const [revokingId, setRevokingId] = useState("");
  const onlyDelivery =
    business?.hasPhysicalLocation === false ||
    business?.validationMode === "delivery_code";
  const supportsDeliveryCodes =
    business?.hasDelivery === true ||
    business?.validationMode === "delivery_code";
  const { data: codesData, mutate: mutateCodes } = useSWR(
    supportsDeliveryCodes ? "/business/me/visit-codes" : null,
    apiFetch,
    { revalidateOnFocus: false },
  );
  const codes = codesData?.codes || [];

  useEffect(() => {
    if (!business?.id) return;
    let active = true;
    const baseUrl = `${CLIENT_URL.replace(/\/+$/, "")}/escanear/${business.id}`;
    const url = version ? `${baseUrl}?v=${version}` : baseUrl;

    import("qrcode")
      .then((module) => {
        const QRCode = module.default ?? module;
        return QRCode.toDataURL(url, {
          width: 640,
          margin: 2,
          errorCorrectionLevel: "M",
          color: { dark: "#231C18", light: "#FFFFFF" },
        });
      })
      .then((dataUrl) => {
        if (active) {
          setQr(dataUrl);
          setError("");
        }
      })
      .catch(() => {
        if (active) setError("No se pudo generar el código QR.");
      });

    return () => {
      active = false;
    };
  }, [business?.id, version]);

  if (!ready) {
    return (
      <div className="rounded-[24px] bg-soft p-8 text-center text-sm text-muted">
        Cargando panel…
      </div>
    );
  }

  if (!business) {
    return (
      <div className="rounded-[24px] bg-soft p-8 text-center text-sm text-muted">
        No hay un negocio asociado a esta cuenta.
      </div>
    );
  }

  const download = () => {
    if (!qr) return;
    const link = document.createElement("a");
    link.href = qr;
    link.download = `comidastop-${business.id}.png`;
    link.click();
  };

  const codeLink = (code) =>
    `${CLIENT_URL.replace(
      /\/+$/,
      "",
    )}/escanear/${business.id}?codigo=${encodeURIComponent(code)}`;

  const buildCodeMessage = (code) =>
    `Hola, tu pedido de ${business.name} está listo. Para validar tu visita en comidasTop y votar, abre este enlace: ${codeLink(
      code,
    )}`;

  const copyValue = async (value, key) => {
    try {
      await copyText(value);
      setCopied(key);
      window.setTimeout(() => setCopied(""), 2000);
    } catch {
      // Sin permisos de portapapeles.
    }
  };

  const shareWhatsApp = (code) => {
    const url = `https://wa.me/?text=${encodeURIComponent(
      buildCodeMessage(code),
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const generateCode = async (event) => {
    event.preventDefault();
    setGenerating(true);
    setCodeError("");
    setCodeMessage("");
    try {
      const payload = await apiFetch("/business/me/visit-codes", {
        method: "POST",
        body: JSON.stringify({
          note,
          validityHours: Number(validityHours),
          maxUses: Number(maxUses),
        }),
      });
      setGeneratedCode(payload.code);
      setNote("");
      setCodeMessage(
        "Código generado. Compártelo con el cliente por WhatsApp.",
      );
      await mutateCodes();
    } catch (generateError) {
      setCodeError(
        generateError.message || "No se pudo generar el código de entrega.",
      );
    } finally {
      setGenerating(false);
    }
  };

  const revokeCode = async (code) => {
    if (
      !window.confirm(
        "¿Revocar este código? El cliente ya no podrá usarlo para validar su visita.",
      )
    ) {
      return;
    }
    setRevokingId(code.id);
    setCodeError("");
    try {
      await apiFetch(`/business/me/visit-codes/${code.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "revoked" }),
      });
      await mutateCodes();
    } catch (revokeError) {
      setCodeError(revokeError.message || "No se pudo revocar el código.");
    } finally {
      setRevokingId("");
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
        Acceso de clientes
      </p>
      <h1 className="mt-2 font-display text-[38px] leading-none tracking-[-0.045em] text-ink">
        Tu código QR
      </h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        Coloca este código en las mesas o en la entrada de {business.name}. Tus
        clientes lo escanean desde comidasTop para puntuar tus platos.
      </p>

      <section className="mt-6 rounded-[28px] bg-white p-5 shadow-sm sm:p-7">
        <div className="mx-auto flex max-w-sm flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-tint">
            <QrCode className="h-6 w-6 text-accent" aria-hidden="true" />
          </span>
          <h2 className="mt-3 font-display text-2xl tracking-[-0.03em] text-ink">
            Escanea para puntuar
          </h2>
          <p className="mt-1 text-xs leading-5 text-muted">
            {onlyDelivery
              ? `El QR abre la pantalla de validación de ${business.name}. El cliente puede ingresar el código de entrega que le enviaste.`
              : `El QR abre la pantalla de puntuación de ${business.name}. El cliente debe permitir la ubicación para confirmar que está en el local.`}
          </p>

          <div className="mt-5 flex min-h-[264px] w-full items-center justify-center rounded-[22px] border border-line bg-soft p-4">
            {qr ? (
              <Image
                src={qr}
                alt={`Código QR de ${business.name}`}
                width={320}
                height={320}
                unoptimized
                className="h-auto w-full max-w-[320px]"
              />
            ) : (
              <span className="text-sm text-muted">Generando QR…</span>
            )}
          </div>

          {error ? (
            <p className="mt-3 text-xs font-semibold text-accent">{error}</p>
          ) : null}

          <div className="mt-5 flex w-full flex-wrap justify-center gap-2">
            <Button type="button" onClick={download} disabled={!qr}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Descargar
            </Button>
            <Button type="button" variant="secondary" onClick={() => window.print()} disabled={!qr}>
              <Printer className="h-4 w-4" aria-hidden="true" />
              Imprimir
            </Button>
          </div>
          <Button
            type="button"
            variant="outline"
            className="mt-2 w-full"
            onClick={() => setVersion(Date.now())}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Generar un QR nuevo
          </Button>
        </div>
      </section>

      <div className="mt-4 rounded-[24px] bg-amber-tint p-4 text-xs leading-5 text-[#6a4700]">
        Cada vez que generes un QR nuevo, la imagen cambia. Si ya imprimiste el
        anterior, reemplázalo por el nuevo.
      </div>

      <section className="mt-6 rounded-[28px] bg-white p-5 shadow-sm sm:p-7">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-tint">
            <KeyRound className="h-6 w-6 text-accent" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              Validación de votos
            </p>
            <h2 className="mt-1 font-display text-2xl tracking-[-0.03em] text-ink">
              Códigos de entrega
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted">
              Para negocios con delivery o sin local físico. Genera un código
              por pedido, con una nota para identificarlo, y envíalo por
              WhatsApp al cliente. Podrá abrir el enlace o escribir el código en
              el escáner para validar su visita y votar.
            </p>
          </div>
        </div>

        {supportsDeliveryCodes ? (
          <>
            <form
              onSubmit={generateCode}
              className="mt-4 grid gap-3 sm:grid-cols-3"
            >
              <Field
                label="Nota (opcional)"
                value={note}
                onChange={setNote}
                placeholder="Ej. Pedido de María"
              />
              <Field
                label="Vigencia (horas)"
                type="number"
                value={validityHours}
                onChange={setValidityHours}
                helper="Máximo 168 horas."
              />
              <Field
                label="Usos permitidos"
                type="number"
                value={maxUses}
                onChange={setMaxUses}
                helper="1 = un solo cliente."
              />
              <div className="sm:col-span-3">
                <Button type="submit" disabled={generating}>
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                  {generating ? "Generando…" : "Generar código"}
                </Button>
              </div>
            </form>

            {codeError ? (
              <p className="mt-3 rounded-2xl bg-accent-tint p-3 text-xs font-semibold leading-5 text-accent">
                {codeError}
              </p>
            ) : null}
            {codeMessage ? (
              <p className="mt-3 rounded-2xl bg-green-tint p-3 text-xs font-semibold leading-5 text-open">
                {codeMessage}
              </p>
            ) : null}

            {generatedCode ? (
              <div className="mt-4 rounded-[24px] border border-accent/30 bg-accent-tint/40 p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Código generado
                </p>
                <p className="mt-1 font-display text-4xl tracking-[0.2em] text-ink">
                  {generatedCode.code}
                </p>
                <p className="mt-1 text-[11px] leading-5 text-muted">
                  Vence {formatDateTime(generatedCode.expiresAt)} ·{" "}
                  {generatedCode.maxUses}{" "}
                  {generatedCode.maxUses === 1 ? "uso" : "usos"}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() =>
                      copyValue(generatedCode.code, "generated-code")
                    }
                  >
                    {copied === "generated-code" ? (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    )}
                    {copied === "generated-code"
                      ? "Copiado"
                      : "Copiar código"}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() =>
                      copyValue(codeLink(generatedCode.code), "generated-link")
                    }
                  >
                    {copied === "generated-link" ? (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    )}
                    {copied === "generated-link"
                      ? "Copiado"
                      : "Copiar enlace"}
                  </Button>
                  <Button
                    type="button"
                    onClick={() => shareWhatsApp(generatedCode.code)}
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Enviar por WhatsApp
                  </Button>
                </div>
                <p className="mt-3 break-all rounded-2xl bg-white p-3 text-[11px] leading-5 text-muted">
                  {codeLink(generatedCode.code)}
                </p>
              </div>
            ) : null}

            <div className="mt-5">
              <p className="text-sm font-semibold text-ink">
                Códigos recientes
              </p>
              {codes.length ? (
                <div className="mt-2 overflow-hidden rounded-2xl border border-line">
                  {codes.map((code, index) => (
                    <div
                      key={code.id}
                      className={`flex flex-wrap items-center gap-2 px-3 py-2.5 ${
                        index > 0 ? "border-t border-line" : ""
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block font-mono text-sm font-semibold tracking-[0.12em] text-ink">
                          {code.code}
                        </span>
                        <span className="block text-[11px] leading-5 text-muted">
                          {code.uses}/{code.maxUses} usos · Vence{" "}
                          {formatDateTime(code.expiresAt)}
                          {code.note ? ` · ${code.note}` : ""}
                        </span>
                      </span>
                      <Pill tone={codeStatusTone(code.status)}>
                        {codeStatusLabel(code.status)}
                      </Pill>
                      {code.status === "active" ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              copyValue(code.code, `code-${code.id}`)
                            }
                            className="inline-flex min-h-8 items-center gap-1 rounded-full bg-beige px-2.5 text-[11px] font-semibold text-ink transition hover:bg-[#ebe0d4]"
                          >
                            {copied === `code-${code.id}` ? (
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            {copied === `code-${code.id}`
                              ? "Copiado"
                              : "Copiar"}
                          </button>
                          <button
                            type="button"
                            onClick={() => shareWhatsApp(code.code)}
                            className="inline-flex min-h-8 items-center gap-1 rounded-full bg-beige px-2.5 text-[11px] font-semibold text-ink transition hover:bg-[#ebe0d4]"
                          >
                            <Send className="h-3.5 w-3.5" aria-hidden="true" />
                            WhatsApp
                          </button>
                          <button
                            type="button"
                            onClick={() => revokeCode(code)}
                            disabled={revokingId === code.id}
                            className="inline-flex min-h-8 items-center gap-1 rounded-full bg-accent-tint px-2.5 text-[11px] font-semibold text-accent transition hover:bg-[#f7d4c8] disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            {revokingId === code.id
                              ? "Revocando…"
                              : "Revocar"}
                          </button>
                        </>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 rounded-2xl bg-soft p-3 text-xs text-muted">
                  Aún no has generado códigos de entrega.
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="mt-4 rounded-2xl bg-amber-tint p-4 text-xs leading-5 text-[#6a4700]">
            Tu negocio está configurado para validar los votos por GPS. Si
            ofreces delivery, activa la opción de delivery en tu perfil para
            poder generar códigos de entrega.
          </div>
        )}
      </section>
    </div>
  );
}
