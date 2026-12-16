"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Eye, EyeOff, Star, Trash2 } from "lucide-react";
import { formatScore, getAdjustedProductScore } from "@/lib/scoring";
import { formatPriceSummary } from "@/lib/price";

const pillTones = {
  beige: "bg-beige text-ink",
  accent: "bg-accent text-white",
  open: "bg-green-tint text-open",
  amber: "bg-amber-tint text-[#6a4700]",
  dark: "bg-ink text-white",
  red: "bg-accent-tint text-accent",
};

export function Pill({ children, tone = "beige", className = "" }) {
  return (
    <span
      className={`inline-flex min-h-6 items-center rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none ${pillTones[tone] || pillTones.beige} ${className}`}
    >
      {children}
    </span>
  );
}

export function SectionTitle({ title, description, action, href }) {
  return (
    <div className="mb-3 mt-8 flex items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-[24px] leading-tight tracking-[-0.03em] text-ink">
          {title}
        </h2>
        {description ? (
          <p className="mt-1 text-sm leading-5 text-muted">{description}</p>
        ) : null}
      </div>
      {action && href ? (
        <Link
          href={href}
          className="flex shrink-0 items-center gap-1 text-sm font-semibold text-accent hover:underline"
        >
          {action}
          <ChevronRight className="h-4 w-4" />
        </Link>
      ) : null}
    </div>
  );
}

export function RatingLine({ score, count, compact = false }) {
  return (
    <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-ink">
      <Star className="h-4 w-4 fill-mustard text-mustard" />
      {formatScore(score)}
      {typeof count === "number" ? (
        <span className="font-normal text-muted">
          · {count}
          {compact ? "" : " puntuaciones"}
        </span>
      ) : null}
    </span>
  );
}

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}) {
  const variants = {
    primary: "bg-accent text-white hover:bg-[#b33a0d]",
    secondary: "bg-beige text-ink hover:bg-[#ebe0d4]",
    outline: "border border-line bg-white text-ink hover:bg-soft",
  };

  return (
    <button
      {...props}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-8 w-14 shrink-0 rounded-full p-1 transition ${
        checked ? "bg-open" : "bg-line"
      }`}
    >
      <span
        className={`block h-6 w-6 rounded-full bg-white shadow-sm transition ${
          checked ? "translate-x-6" : "translate-x-0"
        }`}
      />
    </button>
  );
}

export function Field({
  label,
  value,
  onChange,
  placeholder = "",
  type = "text",
  multiline = false,
  helper,
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password" && !multiline;
  const resolvedType = isPassword && showPassword ? "text" : type;
  const baseInputClass =
    "w-full rounded-2xl border border-line bg-soft px-4 py-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent/60 focus:bg-white";
  const inputClass = `mt-1.5 ${baseInputClass}`;

  return (
    <label className="block text-sm font-semibold text-ink">
      {label}
      {multiline ? (
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          rows={4}
          className={`${inputClass} resize-y`}
        />
      ) : isPassword ? (
        <span className="relative mt-1.5 block">
          <input
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            type={resolvedType}
            className={`${baseInputClass} pr-12`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            title={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-beige hover:text-ink"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </span>
      ) : (
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          type={type}
          className={inputClass}
        />
      )}
      {helper ? (
        <span className="mt-1 block text-[11px] font-normal leading-4 text-muted">
          {helper}
        </span>
      ) : null}
    </label>
  );
}

export function Select({ label, value, onChange, children }) {
  return (
    <label className="block text-sm font-semibold text-ink">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 w-full rounded-2xl border border-line bg-soft px-4 py-3 text-sm text-ink outline-none focus:border-accent/60 focus:bg-white"
      >
        {children}
      </select>
    </label>
  );
}

export function ProductCard({ product, category, onEdit, onToggle, onRemove }) {
  return (
    <article className="flex self-start flex-col rounded-[24px] border border-line/70 bg-white/65 p-3 shadow-sm backdrop-blur-[2px]">
      <div className="flex items-start justify-between gap-2">
        <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-amber-tint text-[28px]">
          {product.cardImageUrl || product.image ? (
            <Image
              src={product.cardImageUrl || product.image}
              alt=""
              fill
              unoptimized
              sizes="48px"
              className="object-cover"
            />
          ) : (
            product.emoji || "🍽️"
          )}
        </span>
        <div className="flex items-center gap-1">
          {product.isActive !== false && onRemove ? (
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Quitar ${product.name} del menú`}
              title="Quitar del menú"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-muted transition hover:bg-accent hover:text-white"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={onEdit}
            className="rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-accent transition hover:bg-accent hover:text-white"
          >
            Editar
          </button>
        </div>
      </div>
      <h3 className="mt-2 line-clamp-2 text-[14px] font-semibold leading-5 text-ink">
        {product.name}
      </h3>
      <p className="mt-1 text-[11px] text-muted">{category?.label}</p>
      <p className="mt-0.5 text-[11px] font-semibold text-ink">
        {formatPriceSummary(product) || "Sin precio"}
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-1.5">
        {product.ratingsCount > 0 ? (
          <RatingLine
            score={getAdjustedProductScore(product)}
            count={product.ratingsCount}
            compact
          />
        ) : (
          <span className="text-[11px] text-muted">Sin puntuación</span>
        )}
        {product.ratingsCount > 0 && product.ratingsCount < 5 ? (
          <Pill tone="amber">Muestra pequeña</Pill>
        ) : null}
        {product.isActive === false ? <Pill tone="red">Oculto</Pill> : null}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2 border-t border-line pt-2.5">
        <span className="text-[11px] font-semibold text-ink">
          {product.isAvailable ? "Disponible hoy" : "Agotado por hoy"}
        </span>
        <Toggle
          checked={product.isAvailable}
          onChange={(value) => onToggle(product.id, value)}
          label={`Disponibilidad de ${product.name}`}
        />
      </div>
    </article>
  );
}
