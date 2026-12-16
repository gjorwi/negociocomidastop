import Link from "next/link";
import {
  ArrowRight,
  Gift,
  KeyRound,
  LifeBuoy,
  Mail,
  QrCode,
  Star,
  Store,
  UtensilsCrossed,
} from "lucide-react";

export const metadata = {
  title: "Soporte · comidasTop Negocios",
  description: "Ayuda y contacto para negocios registrados en comidasTop.",
};

const topics = [
  {
    icon: Store,
    title: "Datos del negocio e imágenes",
    text: "En Mi local puedes cambiar la descripción, dirección, teléfono, horario, logo, portada, categorías y opciones de delivery. También puedes completar la cédula del responsable.",
    href: "/local",
    action: "Ir a Mi local",
  },
  {
    icon: UtensilsCrossed,
    title: "Menú y disponibilidad",
    text: "En Menú puedes agregar, editar u ocultar platos, actualizar precios, fotos y marcar si están disponibles hoy.",
    href: "/menu",
    action: "Ir al menú",
  },
  {
    icon: QrCode,
    title: "QR y códigos de entrega",
    text: "Si tienes local físico, tus clientes validan la visita escaneando el QR. Si ofreces delivery, puedes generar un código por pedido con nota, vigencia y usos permitidos.",
    href: "/qr",
    action: "Ver QR y códigos",
  },
  {
    icon: Gift,
    title: "Cupones y recompensas",
    text: "Crea cupones con descuentos, stock, vigencia y límites. Los clientes los adquieren con los puntos que ganan al puntuar y los canjean en tu negocio.",
    href: "/cupones",
    action: "Gestionar cupones",
  },
];

const faqs = [
  {
    question: "¿Cómo recupero mi contraseña?",
    answer:
      "En el inicio de sesión usa “¿Olvidaste tu contraseña?” e indica el correo y la cédula del responsable. La solicitud llega al administrador, quien verifica y realiza el reseteo. Si necesitas que te reenvíen la contraseña temporal, contacta a soporte.",
  },
  {
    question: "¿Cómo hago para que mi negocio aparezca como abierto?",
    answer:
      "Entra a Mi local y activa el estado del establecimiento cuando estés atendiendo. Es muy importante mantenerlo actualizado para que los clientes sepan si pueden visitarte o pedir delivery.",
  },
  {
    question: "¿Por qué mis clientes deben dejar comentario en puntuaciones de 1 o 2 estrellas?",
    answer:
      "Las puntuaciones bajas requieren una explicación para que el negocio pueda identificar el problema y corregirlo. Esa sugerencia es privada: se comparte contigo y con la administración, no se publica como reseña.",
  },
  {
    question: "¿Cómo se calculan las posiciones y reconocimientos?",
    answer:
      "Las posiciones se calculan automáticamente con las puntuaciones de los últimos 12 meses. Los reconocimientos son emitidos por comidasTop y no se pueden comprar ni editar desde el panel.",
  },
  {
    question: "¿Puedo tener local físico y delivery al mismo tiempo?",
    answer:
      "Sí. Activa ambas opciones en Mi local o solicita al administrador que las habilite. El QR seguirá validando por ubicación y además podrás generar códigos de entrega para tus pedidos.",
  },
];

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
        Ayuda para negocios
      </p>
      <h1 className="mt-2 font-display text-[38px] leading-none tracking-[-0.045em] text-ink">
        Soporte
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
        ¿Tienes problemas con tu cuenta, tu menú, tus códigos de entrega o tus
        cupones? Revisa las respuestas frecuentes o escríbenos.
      </p>

      <section className="mt-5 flex flex-col gap-4 rounded-[28px] bg-accent p-5 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <LifeBuoy className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-2xl tracking-[-0.03em]">
              Contacto de soporte
            </h2>
            <p className="mt-1 max-w-md text-sm leading-6 text-white/80">
              Escríbenos indicando el nombre del negocio, el correo de la cuenta
              y una descripción clara de lo que necesitas. Te responderemos por
              correo.
            </p>
          </div>
        </div>
        <a
          href="mailto:soporte@comidastop.app?subject=Ayuda%20con%20mi%20negocio%20en%20comidasTop"
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-accent transition hover:bg-cream"
        >
          <Mail className="h-4 w-4" aria-hidden="true" />
          soporte@comidastop.app
        </a>
      </section>

      <section className="mt-6">
        <h2 className="font-display text-2xl tracking-[-0.03em] text-ink">
          Guías rápidas
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {topics.map(({ icon: Icon, title, text, href, action }) => (
            <article
              key={title}
              className="flex flex-col rounded-[24px] bg-white p-4 shadow-sm"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent-tint text-accent">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-sm font-semibold text-ink">{title}</h3>
              <p className="mt-1 flex-1 text-xs leading-5 text-muted">{text}</p>
              <Link
                href={href}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
              >
                {action}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <h2 className="font-display text-2xl tracking-[-0.03em] text-ink">
          Preguntas frecuentes
        </h2>
        <div className="mt-3 space-y-3">
          {faqs.map((item) => (
            <details
              key={item.question}
              className="group rounded-[22px] bg-white p-4 shadow-sm"
            >
              <summary className="cursor-pointer list-none text-sm font-semibold text-ink marker:hidden">
                {item.question}
              </summary>
              <p className="mt-2 text-xs leading-6 text-muted">{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <div className="mt-6 flex flex-wrap gap-3 rounded-[24px] bg-amber-tint p-4 text-xs leading-5 text-[#6a4700]">
        <KeyRound className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>
          Por seguridad, nunca compartas tu contraseña con terceros. Si
          necesitas cambiar tu contraseña, hazlo desde{" "}
          <Link href="/local" className="font-semibold underline">
            Mi local → Seguridad
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
