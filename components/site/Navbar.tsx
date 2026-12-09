"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { usePathname } from "next/navigation";
import CartButton from "./CartButton";
import AnimatedLogo from "./AnimatedLogo";
import useDialogo from "./useDialogo";
import AnimatedBurger from "./AnimatedBurger";
import { trackWhatsApp } from "./WhatsAppLink";
import { track } from "@/lib/analitica";
import { waHref } from "@/lib/whatsapp";

const NAV_LINKS = [
  { href: "/productos", label: "Catálogo" },
  { href: "/personaliza", label: "Personalización" },
  { href: "/servicios", label: "Servicios" },
  { href: "/talleres", label: "Talleres" },
  { href: "/clases", label: "Clases" },
  { href: "/club-creativo", label: "Club Creativo" },
];

const EASE = "cubic-bezier(0.76, 0, 0.24, 1)";
const FG = "#F3E6CF";

function IgIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <rect x="2" y="2" width="20" height="20" rx="5" stroke={FG} strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4.5" stroke={FG} strokeWidth="1.8" />
      <circle cx="17.5" cy="6.5" r="1.2" fill={FG} />
    </svg>
  );
}

function FbIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" stroke={FG} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TkIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" stroke={FG} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function WaIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" stroke={FG} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const SOCIALS: { href: string; label: string; Icon: () => React.JSX.Element; medir?: () => void }[] = [
  { href: "https://instagram.com/papela.atelier", label: "Instagram", Icon: IgIcon, medir: () => track("pa_click_instagram", { ubicacion: "navbar_menu" }) },
  { href: "https://www.facebook.com/papelaatelier/", label: "Facebook", Icon: FbIcon },
  { href: "https://tiktok.com/@papela.atelier", label: "TikTok", Icon: TkIcon, medir: () => track("pa_click_tiktok", { ubicacion: "navbar_menu" }) },
  { href: waHref(), label: "WhatsApp", Icon: WaIcon, medir: () => trackWhatsApp("navbar_menu") },
];

const HOVER_FG = "rgba(243,230,207,0.5)";
const socialDelay = 0.15 + NAV_LINKS.length * 0.08 + 0.1;

function MobileMenu({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);
  // `visible` is separate from `isOpen` so we can mount first, then animate in
  const [visible, setVisible] = useState(false);
  const portalRef = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Diálogo accesible: Escape cierra, el foco entra al menú y vuelve a la
  // hamburguesa al cerrar, y el resto de la página queda `inert` — salvo la
  // hamburguesa (data-dialogo-permitir), que dibuja la ✕ sobre el menú.
  useDialogo({ abierto: isOpen && mounted, onClose, panelRef });

  useEffect(() => {
    let el = document.getElementById("papela-hamburger-portal");
    if (!el) {
      el = document.createElement("div");
      el.id = "papela-hamburger-portal";
      document.body.appendChild(el);
    }
    portalRef.current = el;
    return () => {
      document.body.style.overflow = "";
      if (el && el.parentNode) {
        el.parentNode.removeChild(el);
      }
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      // Intentional: opening mounts the portal before the enter animation.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMounted(true);
      document.body.style.overflow = "hidden";
      // Wait 2 frames so the DOM paints the initial clip-path before transitioning
      requestAnimationFrame(() =>
        requestAnimationFrame(() => setVisible(true))
      );
    } else {
      setVisible(false);
      document.body.style.overflow = "";
      const t = setTimeout(() => setMounted(false), 700);
      return () => clearTimeout(t);
    }
  }, [isOpen]);

  // portalRef holds the host node created in an effect; reading it to gate the
  // render is intentional for this createPortal pattern.
  // eslint-disable-next-line react-hooks/refs
  if (!mounted || !portalRef.current) return null;

  return createPortal(
    <div
      ref={panelRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Menú"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100002,
        outline: "none",
        backgroundColor: "var(--color-verde)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "110px 8vw 20px",
        boxSizing: "border-box",
        overflow: "hidden",
        clipPath: visible ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)",
        WebkitClipPath: visible ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)",
        transition: `clip-path 0.65s ${EASE}, -webkit-clip-path 0.65s ${EASE}`,
        WebkitTapHighlightColor: "transparent",
      }}
    >
      {/* Logo top center */}
      <div style={{ position: "absolute", top: 16, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: visible ? 1 : 0, transition: "opacity 0.3s ease 0.3s" }}>
        <Link href="/" onClick={onClose} aria-label="Papela Atelier — inicio">
          <AnimatedLogo className="w-[80px] h-[80px]" />
        </Link>
      </div>

      {/* Nav links */}
      <nav style={{ display: "flex", flexDirection: "column", width: "100%" }}>
        {NAV_LINKS.map((link, i) => (
          <a
            key={link.href}
            href={link.href}
            onClick={onClose}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = HOVER_FG; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = FG; }}
            style={{
              display: "block",
              fontFamily: "PP Editorial New, serif",
              fontSize: "clamp(1.9rem, 9vw, 4rem)",
              fontWeight: 300,
              color: FG,
              textDecoration: "none",
              lineHeight: 1.15,
              paddingTop: 7,
              paddingBottom: 7,
              borderBottom: "1px solid rgba(243,230,207,0.18)",
              opacity: visible ? 1 : 0,
              transform: visible ? "translateY(0)" : "translateY(30px)",
              transition: [
                `opacity 0.5s ease ${0.15 + i * 0.08}s`,
                `transform 0.6s ${EASE} ${0.15 + i * 0.08}s`,
                "color 0.15s ease",
              ].join(", "),
              WebkitTapHighlightColor: "transparent",
              touchAction: "manipulation",
            }}
          >
            {link.label}
          </a>
        ))}
      </nav>

      {/* Social icons */}
      <div
        style={{
          display: "flex",
          gap: 12,
          marginTop: 22,
          opacity: visible ? 1 : 0,
          transform: visible ? "translateY(0)" : "translateY(20px)",
          transition: `opacity 0.5s ease ${socialDelay}s, transform 0.6s ${EASE} ${socialDelay}s`,
        }}
      >
        {SOCIALS.map(({ href, label, Icon, medir }, i) => (
          <a
            key={i}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            onClick={medir}
            onMouseEnter={(e) => {
              const el = e.currentTarget as HTMLElement;
              el.style.borderColor = FG;
              el.style.background = "rgba(243,230,207,0.1)";
            }}
            onMouseLeave={(e) => {
              const el = e.currentTarget as HTMLElement;
              el.style.borderColor = "rgba(243,230,207,0.3)";
              el.style.background = "transparent";
            }}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 48,
              height: 48,
              borderRadius: "50%",
              border: "1px solid rgba(243,230,207,0.3)",
              textDecoration: "none",
              flexShrink: 0,
              WebkitTapHighlightColor: "transparent",
              touchAction: "manipulation",
              transition: "border-color 0.2s ease, background 0.2s ease",
            }}
          >
            <Icon />
          </a>
        ))}
      </div>

    </div>,
    // eslint-disable-next-line react-hooks/refs
    portalRef.current
  );
}

const NAV_ITEMS = NAV_LINKS;

export default function SiteNavbar() {
  const pathname = usePathname();
  // Páginas con fondo claro (sin hero oscuro) → navbar grande en verde para contraste.
  const onLight =
    !!pathname &&
    (pathname.startsWith("/clases/") ||
      pathname.includes("/checkout") ||
      // Páginas de resultado de pago (tienda, talleres, clases): fondo claro.
      pathname.includes("/pago/") ||
      // Colecciones, tiendas de partners y fichas de producto: fondo claro.
      pathname.startsWith("/productos/") ||
      pathname === "/privacidad" ||
      pathname === "/terminos" ||
      pathname === "/club-creativo/tarjeta");
  const linkClass = onLight
    ? "text-[var(--color-verde)]/85 hover:text-[var(--color-verde)]"
    : "text-[var(--color-cremita)]/80 hover:text-[var(--color-cremita)]";
  const iconColor = onLight ? "#12535C" : FG;
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const openMenu = () => setMenuOpen(true);
  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <MobileMenu isOpen={menuOpen} onClose={closeMenu} />

      <AnimatePresence mode="wait">
        {!scrolled && (
          <motion.header
            key="large-nav"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="fixed top-0 inset-x-0 bg-transparent"
            // Como el nav flotante: sobre el overlay del menú (z-100002) cuando
            // está abierto, para que la hamburguesa/X siga visible y clickeable.
            // El header es SIEMPRE pointer-events none: es una franja fija
            // transparente de 140/170px que taparía los clicks del contenido
            // debajo (p. ej. "Volver al catálogo" en el checkout). Solo los
            // grupos interactivos (links, logo, carrito, hamburguesa)
            // recapturan con pointer-events auto.
            style={{
              zIndex: menuOpen ? 100003 : 50,
              pointerEvents: "none",
            }}
          >
            <nav className="w-[96%] mx-auto relative flex items-center justify-center px-6 md:px-10 h-[140px] md:h-[170px]">
              {/* Desktop: links flank the logo. Each side gets flex-1 so the logo
                  stays centered on the page regardless of the links' width. */}
              <div className="flex items-center w-full gap-6 lg:gap-10 xl:gap-12">
                {/* Left links — flex-1 wrapper keeps the logo page-centered */}
                <div className="flex flex-1 justify-end">
                  <div className="hidden lg:flex items-center gap-6 lg:gap-8 xl:gap-10 pointer-events-auto">
                  {[
                    { href: "/productos", label: "Catálogo" },
                    { href: "/personaliza", label: "Personalización" },
                    { href: "/servicios", label: "Servicios" },
                  ].map((l, i) => (
                    <motion.div
                      key={l.href}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1, duration: 0.3 }}
                    >
                      <Link
                        href={l.href}
                        className={`font-sans text-[17px] xl:text-[20px] font-medium tracking-wide whitespace-nowrap ${linkClass} transition-colors`}
                      >
                        {l.label}
                      </Link>
                    </motion.div>
                  ))}
                  </div>
                </div>

                {/* Center logo — hidden when menu is open */}
                <motion.div
                  className="shrink-0"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: menuOpen ? 0 : 1, scale: 1 }}
                  transition={{ duration: 0.2 }}
                  style={{ pointerEvents: menuOpen ? "none" : "auto" }}
                >
                  <Link href="/" aria-label="Papela Atelier" className="flex flex-col items-center translate-y-5 md:translate-y-7">
                    <AnimatedLogo
                      color={onLight ? "var(--color-verde)" : "var(--color-cremita)"}
                      className="w-[100px] h-[100px] md:w-[130px] md:h-[130px]"
                    />
                  </Link>
                </motion.div>

                {/* Right links — flex-1 wrapper keeps the logo page-centered */}
                <div className="flex flex-1 justify-start">
                  <div className="hidden lg:flex items-center gap-6 lg:gap-8 xl:gap-10 pointer-events-auto">
                  {[
                    { href: "/talleres", label: "Talleres" },
                    { href: "/clases", label: "Clases" },
                    { href: "/club-creativo", label: "Club Creativo" },
                  ].map((l, i) => (
                    <motion.div
                      key={l.href}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1, duration: 0.3 }}
                    >
                      <Link
                        href={l.href}
                        className={`font-sans text-[17px] xl:text-[20px] font-medium tracking-wide whitespace-nowrap ${linkClass} transition-colors`}
                      >
                        {l.label}
                      </Link>
                    </motion.div>
                  ))}
                  </div>
                </div>
              </div>

              {/* Cart — desktop, stays in the corner */}
              <div className="hidden lg:block absolute right-10 top-1/2 -translate-y-1/2 pointer-events-auto">
                <CartButton color={iconColor} />
              </div>

              {/* Mobile/tablet: cart + hamburger */}
              <div
                className="lg:hidden absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-3"
                style={{ zIndex: menuOpen ? 100001 : "auto", pointerEvents: "auto" }}
              >
                <CartButton color={iconColor} />
                <button
                  type="button"
                  onClick={menuOpen ? closeMenu : openMenu}
                  aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
                  aria-expanded={menuOpen}
                  data-dialogo-permitir=""
                  className="p-2"
                  style={{ WebkitTapHighlightColor: "transparent", touchAction: "manipulation" }}
                >
                  <AnimatedBurger isOpen={menuOpen} color={iconColor} />
                </button>
              </div>
            </nav>
          </motion.header>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {scrolled && (
          <motion.nav
            key="floating-nav"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="fixed bottom-5 md:bottom-auto md:top-5 left-1/2 -translate-x-1/2 w-max max-w-[calc(100vw-2rem)] flex items-center gap-4 md:gap-6 px-5 md:px-6 py-3 rounded-full"
            style={{
              background: "rgba(0, 0, 0, 0.4)",
              backdropFilter: "blur(20px) saturate(200%)",
              border: "1px solid rgba(255, 255, 255, 0.2)",
              boxShadow: "0 8px 32px rgba(0, 0, 0, 0.1)",
              zIndex: menuOpen ? 100003 : 50,
            }}
          >
            {/* Logo */}
            <motion.div className="shrink-0" whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }} transition={{ type: "spring", stiffness: 400, damping: 10 }}>
              <Link href="/" aria-label="Papela" className="flex items-center -mx-1">
                <AnimatedLogo color="var(--color-cremita)" className="w-11 h-11" />
              </Link>
            </motion.div>

            <div className="shrink-0 w-px h-6 bg-white/20" />

            {/* Desktop links */}
            <div className="hidden lg:flex items-center gap-6">
              {NAV_ITEMS.map((item, i) => (
                <motion.div
                  key={item.href}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05, duration: 0.2 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Link href={item.href} className="text-white/80 hover:text-white transition-colors text-sm font-medium tracking-wide">
                    {item.label}
                  </Link>
                </motion.div>
              ))}
            </div>

            {/* Cart icon — always visible */}
            <CartButton color="rgba(255,255,255,0.9)" />

            {/* Mobile hamburger */}
            <motion.button
              type="button"
              onClick={menuOpen ? closeMenu : openMenu}
              aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={menuOpen}
              data-dialogo-permitir=""
              className="lg:hidden p-1"
              whileTap={{ scale: 0.95 }}
              style={{
                WebkitTapHighlightColor: "transparent",
                touchAction: "manipulation",
                position: "relative",
                zIndex: menuOpen ? 100001 : "auto",
              }}
            >
              <AnimatedBurger isOpen={menuOpen} color="rgba(255,255,255,0.9)" />
            </motion.button>
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
}
