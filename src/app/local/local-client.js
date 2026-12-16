"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  BadgeCheck,
  Camera,
  Check,
  KeyRound,
  Loader2,
  LocateFixed,
  X,
} from "lucide-react";
import {
  Button,
  Field,
  Pill,
  SectionTitle,
  Toggle,
} from "@/components/ui";
import { LocationPicker } from "@/components/location-picker";
import { useBusiness } from "@/components/business-provider";
import { CategoryIcon } from "@/components/category-icon";
import { compressImage } from "@/lib/image";
import { reverseGeocode } from "@/lib/geo";
import { changePassword } from "@/lib/api";
import { PAYMENT_METHODS } from "@/lib/payment-methods";

export default function BusinessProfileClient() {
  const { business, categories, updateBusiness } = useBusiness();

  if (!business) {
    return (
      <div className="rounded-[24px] bg-soft p-8 text-center text-sm text-muted">
        Cargando perfil…
      </div>
    );
  }

  return (
    <ProfileForm
      key={business.id}
      business={business}
      categories={categories}
      updateBusiness={updateBusiness}
    />
  );
}

function toDraft(business) {
  return {
    ...business,
    categoryKeys: business.categoryKeys?.length
      ? business.categoryKeys
      : [business.categoryKey].filter(Boolean),
    paymentMethods: Array.isArray(business.paymentMethods)
      ? business.paymentMethods
      : [],
    coverImage: "",
    logoImage: "",
    coverImageLegacy: business.coverImage || "",
    logoImageLegacy: business.logoImage || "",
    coverImageRemoved: false,
    logoImageRemoved: false,
  };
}

function ProfileForm({ business, categories, updateBusiness }) {
  const [draft, setDraft] = useState(() => toDraft(business));
  const isPhysical = business.hasPhysicalLocation !== false;
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    JSON.stringify(toDraft(business)),
  );
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [imageError, setImageError] = useState("");
  const [logoError, setLogoError] = useState("");
  const [locationError, setLocationError] = useState("");
  const [locating, setLocating] = useState(false);
  const [addressLoading, setAddressLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const [savedImage, setSavedImage] = useState("");
  const [passwordForm, setPasswordForm] = useState({
    password: "",
    confirmPassword: "",
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSaved, setPasswordSaved] = useState(false);

  const dirty = useMemo(
    () => JSON.stringify(draft) !== savedSnapshot,
    [draft, savedSnapshot],
  );

  useEffect(() => {
    if (!dirty) return undefined;
    const warnBeforeLeaving = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [dirty]);

  const updateDraft = (key, value) => {
    setSaved(false);
    setSaveError("");
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const toggleCategory = (key) => {
    setSaved(false);
    setSaveError("");
    setDraft((current) => {
      const active = current.categoryKeys.includes(key);
      if (active && current.categoryKeys.length === 1) return current;
      return {
        ...current,
        categoryKeys: active
          ? current.categoryKeys.filter((item) => item !== key)
          : [...current.categoryKeys, key],
      };
    });
  };

  const togglePaymentMethod = (key) => {
    setSaved(false);
    setSaveError("");
    setDraft((current) => {
      const methods = Array.isArray(current.paymentMethods)
        ? current.paymentMethods
        : [];
      const active = methods.includes(key);
      return {
        ...current,
        paymentMethods: active
          ? methods.filter((item) => item !== key)
          : [...methods, key],
      };
    });
  };

  const applyLocation = (point) => {
    setLocationError("");
    updateDraft("location", point);
    setAddressLoading(true);
    reverseGeocode(point)
      .then((address) => {
        if (address) updateDraft("address", address);
      })
      .catch(() => {})
      .finally(() => setAddressLoading(false));
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationError(
        "Tu navegador no permite obtener la ubicación. Márcala en el mapa.",
      );
      return;
    }

    setLocationError("");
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
        setLocationError(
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
    setImageError("");
    setSavedImage("");
    setCoverUploading(true);
    try {
      const image = await compressImage(file);
      setDraft((current) => ({
        ...current,
        coverImage: image,
        coverImageUrl: "",
        coverImageLegacy: "",
        coverImageRemoved: false,
      }));
    } catch (error) {
      setImageError(error.message);
    } finally {
      setCoverUploading(false);
    }
  };

  const onLogoChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setLogoError("");
    setSavedImage("");
    setLogoUploading(true);
    try {
      const image = await compressImage(file);
      setDraft((current) => ({
        ...current,
        logoImage: image,
        logoImageUrl: "",
        logoImageLegacy: "",
        logoImageRemoved: false,
      }));
    } catch (error) {
      setLogoError(error.message);
    } finally {
      setLogoUploading(false);
    }
  };

  const persist = async () => {
    const deliveryEnabled = Boolean(draft.hasDelivery);
    const toOptionalNumber = (value) => {
      if (value === "" || value === null || value === undefined) return null;
      const numeric = Number(value);
      return Number.isFinite(numeric) ? numeric : null;
    };

    const {
      coverImage,
      logoImage,
      coverImageUrl,
      coverCardUrl,
      logoImageUrl,
      coverImageLegacy,
      logoImageLegacy,
      coverImageRemoved,
      logoImageRemoved,
      ...rest
    } = draft;
    const imagePayload = {};
    if (coverImage) imagePayload.coverImage = coverImage;
    else if (coverImageRemoved) imagePayload.coverImage = "";
    if (logoImage) imagePayload.logoImage = logoImage;
    else if (logoImageRemoved) imagePayload.logoImage = "";

    setSaving(true);
    setImageError("");
    setLogoError("");
    try {
      const payload = await updateBusiness({
        ...rest,
        ...imagePayload,
        hasDelivery: deliveryEnabled,
        deliveryShortFee: deliveryEnabled
          ? toOptionalNumber(draft.deliveryShortFee)
          : null,
        deliveryLongFee: deliveryEnabled
          ? toOptionalNumber(draft.deliveryLongFee)
          : null,
        freeDeliveryFrom: deliveryEnabled
          ? toOptionalNumber(draft.freeDeliveryFrom)
          : null,
      });
      const savedBusiness = payload?.business;
      if (
        logoImage &&
        !savedBusiness?.logoImageUrl &&
        !savedBusiness?.logoImage
      ) {
        throw new Error(
          "El logo no se guardó correctamente. Intenta de nuevo.",
        );
      }
      if (
        coverImage &&
        !savedBusiness?.coverImageUrl &&
        !savedBusiness?.coverImage
      ) {
        throw new Error(
          "La foto de portada no se guardó correctamente. Intenta de nuevo.",
        );
      }
      const nextDraft = {
        ...draft,
        coverImage: "",
        logoImage: "",
        coverImageLegacy: savedBusiness
          ? savedBusiness.coverImage || ""
          : coverImageLegacy,
        logoImageLegacy: savedBusiness
          ? savedBusiness.logoImage || ""
          : logoImageLegacy,
        coverImageRemoved: false,
        logoImageRemoved: false,
        ...(savedBusiness
          ? {
              coverImageUrl: savedBusiness.coverImageUrl || "",
              coverCardUrl: savedBusiness.coverCardUrl || "",
              logoImageUrl: savedBusiness.logoImageUrl || "",
            }
          : {}),
      };
      setDraft(nextDraft);
      setSavedSnapshot(JSON.stringify(nextDraft));
      setSaved(true);
      setSavedImage(logoImage ? "logo" : coverImage ? "cover" : "");
      setSaveError("");
    } catch (error) {
      setSaved(false);
      setSavedImage("");
      setSaveError(
        error.message || "No pudimos guardar los cambios. Intenta de nuevo.",
      );
      if (logoImage) {
        setLogoError(
          error.message || "No se pudo subir el logo. Intenta de nuevo.",
        );
      }
      if (coverImage) {
        setImageError(
          error.message ||
            "No se pudo subir la foto de portada. Intenta de nuevo.",
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    await persist();
  };

  const updatePasswordField = (key, value) => {
    setPasswordSaved(false);
    setPasswordError("");
    setPasswordForm((current) => ({ ...current, [key]: value }));
  };

  const savePassword = async (event) => {
    event.preventDefault();
    setPasswordError("");
    setPasswordSaved(false);
    if (passwordForm.password.length < 8) {
      setPasswordError("La nueva contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (passwordForm.password !== passwordForm.confirmPassword) {
      setPasswordError("La nueva contraseña y su confirmación no coinciden.");
      return;
    }

    setPasswordSaving(true);
    try {
      await changePassword(
        passwordForm.password,
        passwordForm.confirmPassword,
      );
      setPasswordForm({ password: "", confirmPassword: "" });
      setPasswordSaved(true);
    } catch (error) {
      setPasswordError(
        error.message || "No se pudo cambiar la contraseña.",
      );
    } finally {
      setPasswordSaving(false);
    }
  };

  const changeOpenStatus = async (isOpen) => {
    await updateBusiness({ isOpen });
    setDraft((current) => ({ ...current, isOpen }));
    setSavedSnapshot((current) => {
      const baseline = JSON.parse(current);
      baseline.isOpen = isOpen;
      return JSON.stringify(baseline);
    });
  };

  const hasLocation =
    typeof draft.location?.lat === "number" &&
    Number.isFinite(draft.location.lat) &&
    typeof draft.location?.lng === "number" &&
    Number.isFinite(draft.location.lng);

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
        Perfil público
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <h1 className="font-display text-[38px] leading-none tracking-[-0.045em] text-ink">
          Mi local
        </h1>
        {dirty ? <Pill tone="amber">Cambios sin guardar</Pill> : null}
      </div>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
        Mantén al día los datos que ayudan a tus clientes a encontrarte.
      </p>

      <section className="mt-5 flex flex-col gap-3 rounded-[24px] bg-green-tint p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-ink">
            Estado del establecimiento
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {business.isOpen
              ? "Aparece abierto ahora"
              : "Aparece cerrado ahora"}
          </p>
        </div>
        <Toggle
          checked={business.isOpen}
          onChange={changeOpenStatus}
          label="Estado abierto del establecimiento"
        />
      </section>

      <section className="mt-3 flex gap-3 rounded-[24px] bg-white p-4 shadow-sm">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-green-tint">
          <BadgeCheck className="h-5 w-5 text-open" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink">
            Datos del local verificados
          </p>
          <p className="mt-1 text-xs leading-5 text-muted">
            La verificación confirma información, no es una puntuación de
            calidad.
          </p>
        </div>
        <Pill tone="open">Sistema</Pill>
      </section>

      <section className="mt-3 rounded-[24px] bg-white p-4 shadow-sm sm:p-5">
        <h2 className="font-display text-xl tracking-[-0.03em] text-ink">
          Foto de portada
        </h2>
        <p className="mt-1 text-xs leading-5 text-muted">
          Es la imagen principal que ven los clientes al abrir tu ficha. JPG,
          PNG o WebP (máx. 25 MB); se optimiza automáticamente.
        </p>
        {draft.coverImage || draft.coverImageUrl || draft.coverImageLegacy ? (
          <div className="relative mt-3 h-48 overflow-hidden rounded-[20px] bg-accent-tint sm:h-60">
            <Image
              src={
                draft.coverImage ||
                draft.coverImageUrl ||
                draft.coverImageLegacy
              }
              alt={`Portada de ${draft.name}`}
              fill
              unoptimized
              sizes="(max-width: 768px) 100vw, 768px"
              className="object-cover"
            />
            <button
              type="button"
              onClick={() =>
                setDraft((current) => ({
                  ...current,
                  coverImage: "",
                  coverImageUrl: "",
                  coverImageLegacy: "",
                  coverImageRemoved: true,
                }))
              }
              aria-label="Quitar foto de portada"
              className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink shadow-md"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <label className="mt-3 flex h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-[20px] border border-dashed border-line bg-soft text-sm font-semibold text-muted transition hover:border-accent/50 hover:text-accent">
            <Camera className="h-6 w-6" aria-hidden="true" />
            Elegir foto de portada
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onCoverChange}
              className="sr-only"
            />
          </label>
        )}
        {draft.coverImage || draft.coverImageUrl || draft.coverImageLegacy ? (
          <label className="mt-3 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-accent hover:underline">
            Cambiar foto
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onCoverChange}
              className="sr-only"
            />
          </label>
        ) : null}
        {imageError ? (
          <p className="mt-2 text-xs font-semibold text-accent">{imageError}</p>
        ) : null}
        {coverUploading ? (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Procesando foto…
          </p>
        ) : saving && draft.coverImage ? (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Subiendo foto de portada…
          </p>
        ) : savedImage === "cover" ? (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-open">
            <Check className="h-3.5 w-3.5" />
            Foto de portada actualizada y publicada
          </p>
        ) : draft.coverImage ? (
          <p className="mt-2 text-xs font-semibold text-muted">
            Foto lista. Presiona «Guardar cambios» para publicarla.
          </p>
        ) : null}
      </section>

      <section className="mt-3 rounded-[24px] bg-white p-4 shadow-sm sm:p-5">
        <h2 className="font-display text-xl tracking-[-0.03em] text-ink">
          Logo del negocio
        </h2>
        <p className="mt-1 text-xs leading-5 text-muted">
          Se muestra en un círculo sobre tu portada y en las promociones
          destacadas. Usa una imagen cuadrada.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          {draft.logoImage || draft.logoImageUrl || draft.logoImageLegacy ? (
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full bg-accent-tint ring-4 ring-beige">
              <Image
                src={
                  draft.logoImage ||
                  draft.logoImageUrl ||
                  draft.logoImageLegacy
                }
                alt={`Logo de ${draft.name}`}
                width={96}
                height={96}
                unoptimized
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-accent-tint text-[40px] ring-4 ring-beige">
              {draft.emoji || "🍽️"}
            </span>
          )}
          <div className="flex flex-col items-start gap-2">
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full bg-beige px-4 text-xs font-semibold text-ink transition hover:bg-[#ebe0d4]">
              <Camera className="h-4 w-4 text-accent" aria-hidden="true" />
              {draft.logoImage || draft.logoImageUrl || draft.logoImageLegacy
                ? "Cambiar logo"
                : "Subir logo"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={onLogoChange}
                className="sr-only"
              />
            </label>
            {draft.logoImage || draft.logoImageUrl || draft.logoImageLegacy ? (
              <button
                type="button"
                onClick={() =>
                  setDraft((current) => ({
                    ...current,
                    logoImage: "",
                    logoImageUrl: "",
                    logoImageLegacy: "",
                    logoImageRemoved: true,
                  }))
                }
                className="text-xs font-semibold text-accent hover:underline"
              >
                Quitar logo
              </button>
            ) : (
              <p className="text-[11px] leading-4 text-muted">
                JPG, PNG o WebP (máx. 25 MB). Se optimiza automáticamente y se
                recorta en círculo. Los fondos transparentes se rellenan en
                blanco.
              </p>
            )}
          </div>
        </div>
        {logoError ? (
          <p className="mt-2 text-xs font-semibold text-accent">{logoError}</p>
        ) : null}
        {logoUploading ? (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Procesando logo…
          </p>
        ) : saving && draft.logoImage ? (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Subiendo logo…
          </p>
        ) : savedImage === "logo" ? (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-open">
            <Check className="h-3.5 w-3.5" />
            Logo actualizado y publicado
          </p>
        ) : draft.logoImage ? (
          <p className="mt-2 text-xs font-semibold text-muted">
            Logo listo. Presiona «Guardar cambios» para publicarlo.
          </p>
        ) : null}
      </section>

      <form onSubmit={saveProfile} className="mt-6 max-w-3xl">
        <SectionTitle
          title="Información pública"
          description="Estos datos aparecen en la ficha del establecimiento."
        />
        <div className="space-y-4 rounded-[24px] bg-white p-4 shadow-sm sm:p-5">
          <Field
            label="Nombre del establecimiento"
            value={draft.name}
            onChange={(value) => updateDraft("name", value)}
          />
          <Field
            label="Cédula del responsable"
            value={draft.ownerCedula || ""}
            onChange={(value) => updateDraft("ownerCedula", value)}
            placeholder="Ej. V12345678"
            helper="Se usa para verificar solicitudes de recuperación de contraseña."
          />
          <Field
            label="Descripción"
            value={draft.description}
            onChange={(value) => updateDraft("description", value)}
            multiline
          />
          <div>
            <p className="text-sm font-semibold text-ink">
              Categorías que maneja el local
              <span className="ml-1 text-accent" aria-hidden="true">*</span>
            </p>
            <p className="mt-0.5 text-[11px] leading-4 text-muted">
              Selecciona todas las que apliquen. Se usan para los rankings y los
              tags de tu negocio.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {categories.map((category) => {
                const active = draft.categoryKeys.includes(category.id);
                return (
                  <button
                    key={category.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleCategory(category.id)}
                    className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition ${
                      active
                        ? "border-accent bg-accent text-white"
                        : "border-line bg-soft text-ink hover:border-accent/40"
                    }`}
                  >
                    {active ? (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    ) : null}
                    <CategoryIcon category={category} size="xs" />
                    {category.label}
                  </button>
                );
              })}
              <button
                type="button"
                aria-pressed={draft.categoryKeys.includes("otro")}
                onClick={() => toggleCategory("otro")}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition ${
                  draft.categoryKeys.includes("otro")
                    ? "border-accent bg-accent text-white"
                    : "border-line bg-soft text-ink hover:border-accent/40"
                }`}
              >
                {draft.categoryKeys.includes("otro") ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : null}
                Otro
              </button>
            </div>
            {draft.categoryKeys.includes("otro") ? (
              <Field
                label="Tipo de negocio"
                value={draft.categoryOther || ""}
                onChange={(value) => updateDraft("categoryOther", value)}
                placeholder="Ej. Panadería, heladería, comida china"
                helper="Se muestra en tu ficha cuando la categoría es «Otro»."
              />
            ) : null}
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">
              Tipos de pago que acepta
              <span className="ml-1 text-[11px] font-normal text-muted">
                (opcional)
              </span>
            </p>
            <p className="mt-0.5 text-[11px] leading-4 text-muted">
              Selecciona todos los que disponga. Se muestran en tu ficha
              pública.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {PAYMENT_METHODS.map((method) => {
                const active = (draft.paymentMethods || []).includes(
                  method.id,
                );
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
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-soft px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-ink">
                ¿Ofrece servicio de delivery?
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Se muestra en tu ficha pública.
              </p>
            </div>
            {!isPhysical ? (
              <span className="rounded-full bg-green-tint px-3 py-1 text-[11px] font-semibold text-open">
                Siempre activo
              </span>
            ) : (
              <Toggle
                checked={Boolean(draft.hasDelivery)}
                onChange={(value) => updateDraft("hasDelivery", value)}
                label="El negocio ofrece servicio de delivery"
              />
            )}
          </div>
          {!isPhysical ? (
            <p className="rounded-2xl bg-amber-tint p-3 text-[11px] leading-4 text-[#6a4700]">
              Como tu negocio es solo delivery, los votos se validan con códigos
              de entrega.
            </p>
          ) : null}
          {draft.hasDelivery ? (
            <div className="space-y-4 rounded-2xl bg-soft p-4">
              <div>
                <p className="text-sm font-semibold text-ink">
                  Tarifas de delivery
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  Se muestran en tu ficha pública para que el cliente conozca el
                  costo antes de pedir.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Delivery corto (USD)"
                  type="number"
                  value={
                    draft.deliveryShortFee === null ||
                    draft.deliveryShortFee === undefined
                      ? ""
                      : String(draft.deliveryShortFee)
                  }
                  onChange={(value) => updateDraft("deliveryShortFee", value)}
                  placeholder="Ej. 1.50"
                  helper="Opcional. Zonas cercanas."
                />
                <Field
                  label="Delivery largo (USD)"
                  type="number"
                  value={
                    draft.deliveryLongFee === null ||
                    draft.deliveryLongFee === undefined
                      ? ""
                      : String(draft.deliveryLongFee)
                  }
                  onChange={(value) => updateDraft("deliveryLongFee", value)}
                  placeholder="Ej. 3.00"
                  helper="Opcional. Zonas más lejanas."
                />
              </div>
              <Field
                label="Delivery gratis a partir de (USD)"
                type="number"
                value={
                  draft.freeDeliveryFrom === null ||
                  draft.freeDeliveryFrom === undefined
                    ? ""
                    : String(draft.freeDeliveryFrom)
                }
                onChange={(value) => updateDraft("freeDeliveryFrom", value)}
                placeholder="Ej. 15.00"
                helper="Opcional. Déjalo vacío si no aplica."
              />
            </div>
          ) : null}
        </div>

        <SectionTitle
          title={isPhysical ? "Ubicación" : "Ubicación de la base o cocina"}
          description={
            isPhysical
              ? "Marca el punto exacto del local para la ficha pública y la validación del QR."
              : "Marca dónde se prepara la comida. No se mostrará como local abierto al público."
          }
        />
        <div className="space-y-4 rounded-[24px] bg-white p-4 shadow-sm sm:p-5">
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
              {isPhysical
                ? "Toca el mapa o arrastra el marcador para ajustar la ubicación."
                : "Marca la ubicación donde se prepara la comida. No se usará para validar votos por GPS."}
            </p>
          </div>

          <LocationPicker
            value={hasLocation ? draft.location : null}
            onChange={applyLocation}
          />

          {hasLocation ? (
            <p className="text-[11px] font-semibold text-open">
              {isPhysical ? "Ubicación marcada" : "Base marcada"}:{" "}
              {draft.location.lat.toFixed(5)}, {draft.location.lng.toFixed(5)}
            </p>
          ) : (
            <p className="rounded-2xl bg-amber-tint p-3 text-[11px] font-semibold leading-4 text-[#6a4700]">
              {isPhysical
                ? "Aún no hay una ubicación marcada. Sin ella, los clientes no podrán validar el escaneo del QR."
                : "Aún no hay una ubicación marcada. Indícanos dónde se prepara la comida."}
            </p>
          )}

          {locationError ? (
            <p className="text-xs font-semibold text-accent">{locationError}</p>
          ) : null}

          <Field
            label="Dirección"
            value={draft.address}
            onChange={(value) => updateDraft("address", value)}
            helper={
              addressLoading
                ? "Buscando la dirección del punto marcado…"
                : "Se completa desde el mapa. Puedes editarla."
            }
          />
          <Field
            label="Referencia de ubicación"
            value={draft.locationReference || ""}
            onChange={(value) => updateDraft("locationReference", value)}
            placeholder="Ej. Cerca del estadio municipal, al lado de la policía"
            helper="Opcional. Describe puntos de referencia para que tus clientes lleguen más fácil."
            multiline
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <Field
              label="Municipio"
              value={draft.municipality || ""}
              onChange={(value) => updateDraft("municipality", value)}
            />
            <Field
              label="Parroquia"
              value={draft.parish || ""}
              onChange={(value) => updateDraft("parish", value)}
            />
            <Field
              label="Sector (opcional)"
              value={draft.sector || ""}
              onChange={(value) => updateDraft("sector", value)}
            />
          </div>
        </div>

        <SectionTitle title="Contacto y horario" />
        <div className="space-y-4 rounded-[24px] bg-white p-4 shadow-sm sm:p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Teléfono"
              value={draft.phone}
              onChange={(value) => updateDraft("phone", value)}
            />
            <Field
              label="WhatsApp con código de país"
              value={draft.whatsapp}
              onChange={(value) => updateDraft("whatsapp", value)}
            />
          </div>
          <Field
            label="Horario publicado"
            value={draft.hours}
            onChange={(value) => updateDraft("hours", value)}
          />
        </div>

        {business.recognition?.status === "validado" ? (
          <section className="mt-4 flex gap-3 rounded-[24px] bg-amber-tint p-4">
            <span className="text-[28px]">🏅</span>
            <div>
              <p className="text-sm font-semibold text-[#5c3d00]">
                Reconocimiento emitido por comidasTop
              </p>
              <p className="mt-1 text-xs text-[#6a4700]">
                Top {business.recognition.position} de{" "}
                {business.recognition.category.toLowerCase()} en{" "}
                {business.recognition.city}
              </p>
              <p className="mt-1.5 text-[10px] text-[#8a5a00]">
                No se puede editar ni comprar.
              </p>
            </div>
          </section>
        ) : null}

        <div className="mt-5 flex items-center gap-3">
          <Button type="submit" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Guardando…
              </>
            ) : (
              "Guardar cambios"
            )}
          </Button>
          {!saving && saved ? (
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-open">
              <Check className="h-4 w-4" />
              Guardado y publicado
            </span>
          ) : null}
        </div>
        {saveError ? (
          <p className="mt-2 text-xs font-semibold text-accent">{saveError}</p>
        ) : null}
        <p className="mt-3 text-[11px] leading-5 text-muted">
          La portada, el logo y los cambios se publican en tu ficha al guardar.
        </p>
      </form>

      <SectionTitle
        title="Seguridad"
        description="Cambia la contraseña con la que entras al panel del negocio."
      />
      <form
        onSubmit={savePassword}
        className="max-w-3xl space-y-4 rounded-[24px] bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-ink">
          <KeyRound className="h-4 w-4 text-accent" aria-hidden="true" />
          Cambiar contraseña
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Nueva contraseña"
            type="password"
            value={passwordForm.password}
            onChange={(value) => updatePasswordField("password", value)}
            placeholder="Mínimo 8 caracteres"
            helper="Debe tener al menos 8 caracteres."
          />
          <Field
            label="Confirmar contraseña"
            type="password"
            value={passwordForm.confirmPassword}
            onChange={(value) =>
              updatePasswordField("confirmPassword", value)
            }
            placeholder="Repite la nueva contraseña"
          />
        </div>

        {passwordError ? (
          <p className="rounded-2xl bg-accent-tint p-3 text-xs font-semibold leading-5 text-accent">
            {passwordError}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="submit"
            disabled={
              passwordSaving ||
              !passwordForm.password ||
              !passwordForm.confirmPassword
            }
          >
            {passwordSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Guardando…
              </>
            ) : (
              "Guardar contraseña"
            )}
          </Button>
          {passwordSaved ? (
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-open">
              <Check className="h-4 w-4" />
              Contraseña actualizada
            </span>
          ) : null}
        </div>
      </form>

      {dirty ? (
        <div
          role="status"
          className="fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-40 rounded-[20px] bg-ink p-3 text-white shadow-xl md:bottom-6 md:left-auto md:right-6 md:w-[340px]"
        >
          <p className="text-xs font-semibold">Tienes cambios sin guardar</p>
          <p className="mt-0.5 text-[11px] leading-4 text-white/70">
            Guárdalos para que se publiquen en la ficha del negocio.
          </p>
          <button
            type="button"
            onClick={persist}
            disabled={saving}
            className="mt-2 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-ink transition hover:bg-white/90 disabled:cursor-wait disabled:opacity-70"
          >
            {saving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Guardando…
              </>
            ) : (
              "Guardar cambios"
            )}
          </button>
        </div>
      ) : null}
    </div>
  );
}
