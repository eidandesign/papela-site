import { permanentRedirect } from "next/navigation";

// "Creadores en Papela" (nov-2026) ahora es Papela Partners: /partners.
// Se conserva la ruta para que las ligas viejas (footer, redes, correos) sigan
// funcionando.
export default function CreadoresPage() {
  permanentRedirect("/partners");
}
