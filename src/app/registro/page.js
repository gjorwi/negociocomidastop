import RegistroClient from "./registro-client";

export const instant = false;

export const metadata = {
  title: "Registra tu negocio · comidasTop Negocios",
  description:
    "Envía la solicitud para registrar tu establecimiento en comidasTop.",
};

export default function RegistroPage() {
  return <RegistroClient />;
}
