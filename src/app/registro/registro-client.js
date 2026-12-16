"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import useSWR from "swr";
import {
  ArrowRight,
  Camera,
  Check,
  ChevronLeft,
  LocateFixed,
  X,
} from "lucide-react";
import { Button } from "@/components/ui";
import { CategoryIcon } from "@/components/category-icon";
import { LocationPicker } from "@/components/location-picker";
import { apiFetch, submitBusinessRequest } from "@/lib/api";
import { compressImage } from "@/lib/image";
import { reverseGeocode } from "@/lib/geo";
import { PAYMENT_METHODS } from "@/lib/payment-methods";

const CLIENT_URL = (
  process.env.NEXT_PUBLIC_CLIENT_URL || "http://localhost:3000"
).replace(/\/+$/, "");
const OTHER_CATEGORY = "otro";
const REGISTRATION_EXCLUDED_CATEGORIES = new Set([
  "bebidas",
  "postres",
  "cafeteria",
  "ensaladas",
]);

const emptyForm = {
  businessName: "",
  categoryKeys: [],
  categoryOther: "",
  ownerCedula: "",
  hasPhysicalLocation: null,
  hasDelivery: null,
  paymentMethods: [],
  municipality: "",
  parish: "",
  sector: "",
  address: "",
  location: null,
  hours: "",
  description: "",
  ownerName: "",
  email: "",
  phone: "",
  whatsapp: "",
};

const inputClass =
  "mt-1.5 w-full rounded-2xl border border-line bg-soft px-4 py-3 text-sm font-normal text-ink outline-none transition placeholder:text-muted focus:border-accent/60 focus:bg-white";

function Field({ label, helper, required = false, children }) {
  return (
    <label className="block text-sm font-semibold text-ink">
      {label}
      {required ? (
        <span className="ml-1 text-accent" aria-hidden="true">
          *
        </span>
      ) : null}
      {children}
      {helper ? (
        <span className="mt-1 block text-[11px] font-normal leading-4 text-muted">
          {helper}
        </span>
      ) : null}
    </label>
  );
}

function ChoiceButton({ selected, onClick, children }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={`inline-flex min-h-11 flex-1 items-center justify-center rounded-full border text-sm font-semibold transition ${
        selected
          ? "border-accent bg-accent text-white"
          : "border-line bg-soft text-ink hover:border-accent/40"
      }`}
    >
      {children}
    </button>
  );
}

function CategoryPicker({ categories, selected, loading, onToggle }) {
  return (
    <div>
      <p className="text-sm font-semibold text-ink">
        Categorías que maneja el local
        <span className="ml-1 text-accent" aria-hidden="true">
          *
        </span>
      </p>
      <p className="mt-0.5 text-[11px] leading-4 text-muted">
        Selecciona todas las que apliquen. Con ellas se arman los rankings y los
        tags de tu negocio. Podrás ajustarlas después desde tu perfil.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {categories.map((category) => {
          const active = selected.includes(category.id);
          return (
            <button
              key={category.id}
              type="button"
              aria-pressed={active}
              onClick={() => onToggle(category.id)}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition ${
                active
                  ? "border-accent bg-accent text-white"
                  : "border-line bg-soft text-ink hover:border-accent/40"
              }`}
            >
              {active ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
              <CategoryIcon category={category} size="xs" />
              {category.label}
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={selected.includes(OTHER_CATEGORY)}
          onClick={() => onToggle(OTHER_CATEGORY)}
          className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition ${
            selected.includes(OTHER_CATEGORY)
              ? "border-accent bg-accent text-white"
              : "border-line bg-soft text-ink hover:border-accent/40"
          }`}
        >
          {selected.includes(OTHER_CATEGORY) ? (
            <Check className="h-4 w-4" aria-hidden="true" />
          ) : null}
          Otro
        </button>
      </div>
      {loading ? (
        <p className="mt-2 text-xs font-semibold text-muted">
          Cargando categorías…
        </p>
      ) : null}
    </div>
  );
}

export default function RegistroClient() {
  const { data: categoriesData, isLoading: categoriesLoading } = useSWR(
    "/categories",
    apiFetch,
    { revalidateOnFocus: false },
  );
  const categories = categoriesData?.categories || [];
  const selectableCategories = categories.filter(
    (category) => !REGISTRATION_EXCLUDED_CATEGORIES.has(category.id),
  );
  const [form, setForm] = useState(emptyForm);
  const [coverImage, setCoverImage] = useState("");
  const [coverError, setCoverError] = useState("");
  const [locating, setLocating] = useState(false);
  const [addressLoading, setAddressLoading] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(null);

  const set = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

  const toggleCategory = (key) => {
    setForm((current) => {
      const selected = current.categoryKeys.includes(key);
      return {
        ...current,
        categoryKeys: selected
          ? current.categoryKeys.filter((item) => item !== key)
          : [...current.categoryKeys, key],
      };
    });
  };

  const togglePaymentMethod = (key) => {
    setForm((current) => {
      const selected = current.paymentMethods.includes(key);
      return {
        ...current,
        paymentMethods: selected
          ? current.paymentMethods.filter((item) => item !== key)
          : [...current.paymentMethods, key],
      };
    });
  };

  const applyLocation = (point) => {
    set("location", point);
    setAddressLoading(true);
    reverseGeocode(point)
      .then((address) => {
        if (address) set("address", address);
      })
      .catch(() => {})
      .finally(() => setAddressLoading(false));
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError(
        "Tu navegador no permite obtener la ubicación. Márcala en el mapa.",
      );
      return;
    }
    setError("");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        applyLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      () => {
        setLocating(false);
        setError(
          "No pudimos obtener tu ubicación. Revisa los permisos del navegador o márcala en el mapa.",
        );
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  const onCoverChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setCoverError("");
    try {
      setCoverImage(await compressImage(file));
    } catch (imageError) {
      setCoverError(imageError.message);
    }
  };

  const validate = () => {
    const email = form.email.trim().toLowerCase();
    const whatsapp = form.whatsapp.replace(/\D/g, "");

    if (!form.categoryKeys.length) {
      return "Selecciona al menos una categoría que maneje el local.";
    }
    if (form.ownerCedula.replace(/[^0-9a-zA-Z]/g, "").length < 5) {
      return "Escribe una cédula válida del responsable.";
    }
    if (
      form.categoryKeys.includes(OTHER_CATEGORY) &&
      form.categoryOther.trim().length < 2
    ) {
      return 'Escribe el tipo de negocio en la opción "Otro".';
    }
    if (form.hasPhysicalLocation === null) {
      return "Indica si el negocio tiene un local físico abierto al público.";
    }
    if (form.hasPhysicalLocation && form.hasDelivery === null) {
      return "Indica si el negocio ofrece servicio de delivery.";
    }
    if (!coverImage) {
      return "Agrega una foto de portada del negocio.";
    }
    if (!form.location) {
      return "Marca la ubicación en el mapa o usa tu ubicación actual.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return "Escribe un correo válido.";
    }
    if (whatsapp.length < 10) {
      return "Escribe el WhatsApp con código de país, solo con números.";
    }
    if (!termsAccepted) {
      return "Debes aceptar los términos y la política de privacidad.";
    }
    return "";
  };

  const submit = async (event) => {
    event.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      const primaryCategoryKey =
        form.categoryKeys.find((key) => key !== OTHER_CATEGORY) ||
        OTHER_CATEGORY;
      const payload = await submitBusinessRequest({
        businessName: form.businessName.trim(),
        categoryKey: primaryCategoryKey,
        categoryKeys: form.categoryKeys,
        categoryOther: form.categoryKeys.includes(OTHER_CATEGORY)
          ? form.categoryOther.trim()
          : "",
        cedula: form.ownerCedula.trim(),
        hasPhysicalLocation: form.hasPhysicalLocation,
        hasDelivery: form.hasPhysicalLocation ? form.hasDelivery : true,
        paymentMethods: form.paymentMethods,
        municipality: form.municipality.trim(),
        parish: form.parish.trim(),
        sector: form.sector.trim(),
        address: form.address.trim(),
        location: form.location,
        coverImage,
        hours: form.hours.trim(),
        description: form.description.trim(),
        ownerName: form.ownerName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        whatsapp: form.whatsapp.replace(/\D/g, ""),
        termsAccepted: true,
      });
      setSent(payload.request);
    } catch (submitError) {
      setError(
        submitError instanceof TypeError
          ? "No pudimos conectar con el servidor. Intenta más tarde."
          : submitError.message || "No se pudo enviar la solicitud.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="mx-auto max-w-lg px-4 py-8">
        <div className="mb-6 flex items-center justify-center gap-2.5 font-display text-[30px] leading-none tracking-[-0.055em]">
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
        <section className="rounded-[28px] bg-green-tint p-6 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white">
            <Check className="h-7 w-7 text-open" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-[30px] leading-tight tracking-[-0.04em] text-ink">
            Solicitud enviada
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            Recibimos los datos de {sent.businessName}. El equipo los revisará y
            te entregará tus credenciales para administrar tu establecimiento.
          </p>
          <Link
            href="/login"
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold text-white transition hover:bg-[#b33a0d]"
          >
            Volver al acceso
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-5 flex items-center justify-center gap-2.5 font-display text-[30px] leading-none tracking-[-0.055em]">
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
      <p className="text-center text-xs font-semibold uppercase tracking-[0.16em] text-muted">
        Registro de negocios
      </p>

      <Link
        href="/login"
        className="mb-4 mt-5 inline-flex min-h-11 items-center gap-1.5 rounded-full pr-3 text-sm font-semibold text-ink transition hover:text-accent"
      >
        <ChevronLeft className="h-5 w-5 text-accent" aria-hidden="true" />
        Volver al acceso
      </Link>

      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
        Para negocios
      </p>
      <h1 className="mt-2 font-display text-[38px] leading-none tracking-[-0.045em] text-ink">
        Registra tu negocio
      </h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        Envía los datos de tu establecimiento. Al aprobarlo, recibirás las
        credenciales para administrar tu menú.
      </p>
      <p className="mt-3 text-xs font-semibold text-accent">
        <span aria-hidden="true">*</span> Campos obligatorios
      </p>

      <form onSubmit={submit} className="mt-6 space-y-5">
        <section className="space-y-4 rounded-[24px] bg-white p-4 shadow-sm sm:p-5">
          <h2 className="font-display text-xl tracking-[-0.03em] text-ink">
            Tu establecimiento
          </h2>

          <Field label="Nombre del establecimiento" required>
            <input
              required
              value={form.businessName}
              onChange={(event) => set("businessName", event.target.value)}
              placeholder="Ej. Arepera Doña Luisa"
              className={inputClass}
            />
          </Field>

          <CategoryPicker
            categories={selectableCategories}
            selected={form.categoryKeys}
            loading={categoriesLoading}
            onToggle={toggleCategory}
          />

          {form.categoryKeys.includes(OTHER_CATEGORY) ? (
            <Field
              label="Tipo de negocio"
              required
              helper="Ej. Panadería, heladería, cafetería, comida china."
            >
              <input
                required
                value={form.categoryOther}
                onChange={(event) => set("categoryOther", event.target.value)}
                className={inputClass}
              />
            </Field>
          ) : null}

          <div>
            <p className="text-sm font-semibold text-ink">
              Tipos de pago que acepta
              <span className="ml-1 text-[11px] font-normal text-muted">
                (opcional)
              </span>
            </p>
            <p className="mt-0.5 text-[11px] leading-4 text-muted">
              Selecciona todos los que disponga. Se mostrarán en la información
              pública de tu negocio.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {PAYMENT_METHODS.map((method) => {
                const active = form.paymentMethods.includes(method.id);
                return (
                  <button
                    key={method.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => togglePaymentMethod(method.id)}
                    className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition ${
                      active
                        ? "border-accent bg-accent text-white"
                        : "border-line bg-soft text-ink hover:border-accent/40"
                    }`}
                  >
                    {active ? (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    ) : null}
                    {method.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-ink">
              ¿Tienes un local físico abierto al público?
              <span className="ml-1 text-accent" aria-hidden="true">
                *
              </span>
            </p>
            <p className="mt-0.5 text-[11px] leading-4 text-muted">
              Si no tienes local, indícanos igual dónde se prepara la comida.
            </p>
            <div
              role="radiogroup"
              aria-label="¿Tienes un local físico abierto al público?"
              aria-required="true"
              className="mt-1.5 flex gap-2"
            >
              <ChoiceButton
                selected={form.hasPhysicalLocation === true}
                onClick={() => set("hasPhysicalLocation", true)}
              >
                Sí, tengo local
              </ChoiceButton>
              <ChoiceButton
                selected={form.hasPhysicalLocation === false}
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    hasPhysicalLocation: false,
                    hasDelivery: true,
                  }))
                }
              >
                No, solo delivery
              </ChoiceButton>
            </div>
          </div>

          {form.hasPhysicalLocation === true ? (
            <div>
              <p className="text-sm font-semibold text-ink">
                ¿Ofrece servicio de delivery?
                <span className="ml-1 text-accent" aria-hidden="true">
                  *
                </span>
              </p>
              <div
                role="radiogroup"
                aria-label="¿Ofrece servicio de delivery?"
                aria-required="true"
                className="mt-1.5 flex gap-2"
              >
                <ChoiceButton
                  selected={form.hasDelivery === true}
                  onClick={() => set("hasDelivery", true)}
                >
                  Sí, hace delivery
                </ChoiceButton>
                <ChoiceButton
                  selected={form.hasDelivery === false}
                  onClick={() => set("hasDelivery", false)}
                >
                  No, sin delivery
                </ChoiceButton>
              </div>
            </div>
          ) : null}

          {form.hasPhysicalLocation === false ? (
            <p className="rounded-2xl bg-amber-tint p-3 text-[11px] leading-4 text-[#6a4700]">
              Solo delivery: los votos se validarán con un código de entrega.
              La ubicación que indiques se usará como base de preparación.
            </p>
          ) : null}

          <div>
            <p className="text-sm font-semibold text-ink">
              Foto de portada
              <span className="ml-1 text-accent" aria-hidden="true">
                *
              </span>
            </p>
            <p className="mt-0.5 text-[11px] leading-4 text-muted">
              Se verá en la ficha de tu negocio. Usa una foto horizontal de tu
              local o de tus platos.
            </p>
            {coverImage ? (
              <div className="relative mt-2 h-44 overflow-hidden rounded-[20px] bg-accent-tint">
                <Image
                  src={coverImage}
                  alt="Vista previa de la portada"
                  fill
                  unoptimized
                  sizes="(max-width: 640px) 100vw, 640px"
                  className="object-cover"
                />
                <button
                  type="button"
                  onClick={() => setCoverImage("")}
                  aria-label="Quitar la foto de portada"
                  className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink shadow-md"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <label className="mt-2 flex h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-[20px] border border-dashed border-line bg-soft text-sm font-semibold text-muted transition hover:border-accent/50 hover:text-accent">
                <Camera className="h-6 w-6" aria-hidden="true" />
                Elegir foto (JPG, PNG o WebP)
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={onCoverChange}
                  className="sr-only"
                />
              </label>
            )}
            {coverError ? (
              <p className="mt-2 text-xs font-semibold text-accent">
                {coverError}
              </p>
            ) : null}
          </div>

          <Field
            label="Horario"
            helper="Opcional. Ej. Lun–Sáb · 8:00 a. m. – 9:00 p. m."
          >
            <input
              value={form.hours}
              onChange={(event) => set("hours", event.target.value)}
              className={inputClass}
            />
          </Field>
          <Field
            label="Descripción"
            helper="Opcional. Qué ofreces y lo que te distingue."
          >
            <textarea
              value={form.description}
              onChange={(event) => set("description", event.target.value)}
              rows={3}
              className={`${inputClass} resize-y`}
            />
          </Field>
        </section>

        <section className="space-y-4 rounded-[24px] bg-white p-4 shadow-sm sm:p-5">
          <h2 className="font-display text-xl tracking-[-0.03em] text-ink">
            {form.hasPhysicalLocation === false
              ? "Ubicación de la base o cocina"
              : "Ubicación"}{" "}
            <span className="text-accent" aria-hidden="true">*</span>
          </h2>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Municipio" required>
              <input
                required
                value={form.municipality}
                onChange={(event) => set("municipality", event.target.value)}
                placeholder="Ej. Miranda"
                className={inputClass}
              />
            </Field>
            <Field label="Parroquia" required>
              <input
                required
                value={form.parish}
                onChange={(event) => set("parish", event.target.value)}
                placeholder="Ej. Santa Ana"
                className={inputClass}
              />
            </Field>
            <Field label="Sector (opcional)">
              <input
                value={form.sector}
                onChange={(event) => set("sector", event.target.value)}
                placeholder="Ej. Centro"
                className={inputClass}
              />
            </Field>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={useCurrentLocation}
              disabled={locating}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-beige px-4 text-sm font-semibold text-ink transition hover:bg-[#ebe0d4] disabled:opacity-60"
            >
              <LocateFixed className="h-4 w-4 text-accent" aria-hidden="true" />
              {locating ? "Obteniendo ubicación…" : "Usar mi ubicación actual"}
            </button>
            <p className="text-[11px] leading-4 text-muted">
              {form.hasPhysicalLocation === false
                ? "Marca dónde se prepara la comida. No se mostrará como local abierto al público."
                : "Toca el mapa o arrastra el marcador para ajustar la ubicación."}
            </p>
          </div>

          <LocationPicker
            value={form.location}
            onChange={(point) => applyLocation(point)}
          />

          {form.location ? (
            <p className="text-[11px] font-semibold text-open">
              {form.hasPhysicalLocation === false
                ? "Base marcada"
                : "Ubicación marcada"}
              : {form.location.lat.toFixed(5)},{" "}
              {form.location.lng.toFixed(5)}
            </p>
          ) : null}

          <Field
            label={
              form.hasPhysicalLocation === false
                ? "Dirección de la base"
                : "Dirección"
            }
            required
            helper={
              addressLoading
                ? "Buscando la dirección del punto marcado…"
                : form.hasPhysicalLocation === false
                  ? "Se completa desde el mapa. Puedes editarla. No se mostrará públicamente."
                  : "Se completa desde el mapa. Puedes editarla."
            }
          >
            <input
              required
              value={form.address}
              onChange={(event) => set("address", event.target.value)}
              placeholder="Calle, casa o edificio y referencia"
              className={inputClass}
            />
          </Field>
        </section>

        <section className="space-y-4 rounded-[24px] bg-white p-4 shadow-sm sm:p-5">
          <h2 className="font-display text-xl tracking-[-0.03em] text-ink">
            Tus datos de contacto
          </h2>
          <Field label="Nombre del responsable" required>
            <input
              required
              value={form.ownerName}
              onChange={(event) => set("ownerName", event.target.value)}
              className={inputClass}
            />
          </Field>
          <Field
            label="Cédula del responsable"
            required
            helper="Se usa para verificar solicitudes de recuperación de contraseña."
          >
            <input
              required
              value={form.ownerCedula}
              onChange={(event) => set("ownerCedula", event.target.value)}
              placeholder="Ej. V12345678"
              className={inputClass}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Correo"
              required
              helper="Aquí recibirás la respuesta y tus accesos."
            >
              <input
                required
                type="email"
                value={form.email}
                onChange={(event) => set("email", event.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Teléfono" required>
              <input
                required
                type="tel"
                value={form.phone}
                onChange={(event) => set("phone", event.target.value)}
                placeholder="0268-0000000"
                className={inputClass}
              />
            </Field>
          </div>
          <Field
            label="WhatsApp con código de país"
            required
            helper="Solo números. Ej. 584121234567"
          >
            <input
              required
              inputMode="numeric"
              value={form.whatsapp}
              onChange={(event) => set("whatsapp", event.target.value)}
              className={inputClass}
            />
          </Field>
        </section>

        <section className="rounded-[24px] bg-white p-4 shadow-sm sm:p-5">
          <label className="flex items-start gap-3 text-sm leading-6 text-ink">
            <input
              type="checkbox"
              checked={termsAccepted}
              onChange={(event) => setTermsAccepted(event.target.checked)}
              className="mt-1.5 h-4 w-4 shrink-0 accent-[#C9410F]"
            />
            <span>
              He leído y acepto los{" "}
              <a
                href={`${CLIENT_URL}/terminos`}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-accent underline"
              >
                Términos y Condiciones
              </a>{" "}
              y la{" "}
              <a
                href={`${CLIENT_URL}/privacidad`}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-accent underline"
              >
                Política de Privacidad
              </a>
              , incluido el tratamiento de los datos y la ubicación de mi
              negocio.
              <span className="ml-1 font-semibold text-accent" aria-hidden="true">
                *
              </span>
            </span>
          </label>
        </section>

        <div className="rounded-[24px] bg-amber-tint p-4 text-xs leading-5 text-[#6a4700]">
          La solicitud no crea acceso inmediato. El equipo revisa cada negocio
          antes de aprobarlo.
        </div>

        {error ? (
          <p className="rounded-2xl bg-accent-tint p-3 text-sm font-semibold text-accent">
            {error}
          </p>
        ) : null}

        <Button
          type="submit"
          className="w-full"
          disabled={submitting || !termsAccepted}
        >
          {submitting ? "Enviando…" : "Enviar solicitud"}
        </Button>
      </form>
    </div>
  );
}
