"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { Button, Field } from "@/components/ui";
import { useAuth } from "@/components/auth-provider";
import { requestPasswordReset } from "@/lib/api";

export default function LoginClient() {
  const router = useRouter();
  const { login, logout } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetCedula, setResetCedula] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  const openReset = () => {
    setShowReset(true);
    setResetEmail(email);
    setResetCedula("");
    setResetError("");
    setResetMessage("");
  };

  const requestReset = async (event) => {
    event.preventDefault();
    setResetError("");
    setResetMessage("");
    if (resetCedula.replace(/[^0-9a-zA-Z]/g, "").length < 5) {
      setResetError("Escribe una cédula válida.");
      return;
    }
    setResetLoading(true);
    try {
      const payload = await requestPasswordReset(
        resetEmail.trim(),
        resetCedula.trim(),
      );
      setResetMessage(
        payload.message ||
          "Solicitud enviada. El administrador se pondrá en contacto contigo.",
      );
    } catch (requestError) {
      setResetError(
        requestError.message || "No se pudo enviar la solicitud.",
      );
    } finally {
      setResetLoading(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload = await login(email.trim(), password);
      if (!payload.business) {
        logout();
        setError("Esta cuenta no tiene un negocio asociado.");
        return;
      }
      router.replace("/");
    } catch (loginError) {
      setError(loginError.message || "No se pudo iniciar sesión.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-soft px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-5 text-center">
          <div className="flex items-center justify-center gap-2.5 font-display text-[30px] leading-none tracking-[-0.055em]">
            <Image
              src="/logoreal.png"
              alt=""
              width={48}
              height={48}
              priority
              className="h-[60px] w-[60px] rounded-full object-contain"
            />
            <span>
              <span className="text-ink">comidas</span>
              <span className="text-accent">Top</span>
            </span>
          </div>
          <p className="mt-1 text-xs font-semibold uppercase tracking-[0.16em] text-muted">
            Panel de negocios
          </p>
        </div>

        <form
          onSubmit={submit}
          className="rounded-[28px] border border-line bg-white p-6 shadow-sm"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-tint">
            <LockKeyhole className="h-5 w-5 text-accent" />
          </span>
          <h1 className="mt-4 font-display text-3xl tracking-[-0.04em] text-ink">
            Iniciar sesión
          </h1>
          <p className="mt-1.5 text-sm leading-6 text-muted">
            Usa las credenciales aprobadas por el administrador de comidasTop.
          </p>

          <div className="mt-5 space-y-4">
            <Field
              label="Correo"
              value={email}
              onChange={setEmail}
              type="email"
              placeholder="negocio@correo.com"
            />
            <Field
              label="Contraseña"
              value={password}
              onChange={setPassword}
              type="password"
              placeholder="••••••••"
            />
          </div>

          {error ? (
            <p className="mt-4 rounded-2xl bg-accent-tint p-3 text-xs font-semibold leading-5 text-accent">
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            className="mt-5 w-full"
            disabled={loading || !email || !password}
          >
            {loading ? "Ingresando…" : "Entrar al panel"}
          </Button>
        </form>

        {showReset ? (
          <form
            onSubmit={requestReset}
            className="mt-3 rounded-[24px] border border-line bg-white p-5 shadow-sm"
          >
            <h2 className="font-display text-xl tracking-[-0.03em] text-ink">
              Recuperar contraseña
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted">
              Escribe el correo y la cédula de la cuenta de negocio. El
              administrador recibirá la solicitud y cambiará la contraseña con
              el método de reseteo.
            </p>

            {resetMessage ? (
              <p className="mt-3 rounded-2xl bg-green-tint p-3 text-xs font-semibold leading-5 text-open">
                {resetMessage}
              </p>
            ) : (
              <>
                <div className="mt-3 space-y-3">
                  <Field
                    label="Correo de la cuenta"
                    value={resetEmail}
                    onChange={setResetEmail}
                    type="email"
                    placeholder="negocio@correo.com"
                  />
                  <Field
                    label="Cédula del responsable"
                    value={resetCedula}
                    onChange={setResetCedula}
                    placeholder="Ej. V12345678"
                  />
                </div>
                {resetError ? (
                  <p className="mt-3 rounded-2xl bg-accent-tint p-3 text-xs font-semibold leading-5 text-accent">
                    {resetError}
                  </p>
                ) : null}
              </>
            )}

            <div className="mt-4 flex gap-2">
              {resetMessage ? null : (
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={
                    resetLoading ||
                    !resetEmail.trim() ||
                    resetCedula.replace(/[^0-9a-zA-Z]/g, "").length < 5
                  }
                >
                  {resetLoading ? "Enviando…" : "Solicitar cambio"}
                </Button>
              )}
              <Button
                type="button"
                variant="secondary"
                className={resetMessage ? "flex-1" : ""}
                onClick={() => setShowReset(false)}
              >
                Cerrar
              </Button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={openReset}
            className="mt-3 w-full text-center text-xs font-semibold text-accent hover:underline"
          >
            ¿Olvidaste tu contraseña?
          </button>
        )}

        <p className="mt-4 text-center text-xs leading-5 text-muted">
          ¿Aún no tienes acceso?{" "}
          <Link
            href="/registro"
            className="font-semibold text-accent hover:underline"
          >
            Registra tu negocio
          </Link>
        </p>
      </div>
    </div>
  );
}
