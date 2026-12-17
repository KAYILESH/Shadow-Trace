"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield,
  Menu,
  X,
  Fingerprint,
  LogIn,
} from "lucide-react";
import { cn } from "@/backend/helpers/utils";

const navLinks = [
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Contact", href: "#contact" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  return (
    <>
      <motion.header
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "fixed top-0 left-0 right-0 z-50 transition-all duration-500",
          scrolled
            ? "glass-strong py-3 shadow-lg shadow-black/20"
            : "py-5 bg-transparent"
        )}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 lg:px-8">
          {/* Logo */}
          <a href="#" className="group flex items-center gap-2.5">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary/20 to-secondary/20 ring-1 ring-primary/30 transition-all duration-300 group-hover:ring-primary/60 group-hover:shadow-[0_0_15px_rgba(0,245,212,0.2)]">
              <Shield className="h-5 w-5 text-primary transition-transform duration-300 group-hover:scale-110" />
              <div className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-primary animate-pulse-glow" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-lg font-bold tracking-tight text-foreground">
                Scan<span className="text-primary">Radar</span>
              </span>
              <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
                Digital Security
              </span>
            </div>
          </a>

          {/* Desktop Navigation — Liquid Glass Pill with Flow Effect */}
          <nav
            onMouseLeave={() => setHoveredNav(null)}
            className="relative hidden items-center gap-1 rounded-full border border-white/85 bg-white/75 p-1.5 backdrop-blur-xl backdrop-saturate-150 shadow-[0_8px_28px_-4px_rgba(15,23,42,0.12),0_0_20px_rgba(255,107,0,0.08),inset_0_1px_1px_rgba(255,255,255,0.95)] md:flex"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent"
            />
            {navLinks.map((link) => {
              const isHovered = hoveredNav === link.href;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onMouseEnter={() => setHoveredNav(link.href)}
                  className="relative z-10 rounded-full px-4 py-1.5 text-sm font-semibold text-foreground/85 transition-colors duration-300 hover:text-primary"
                >
                  {isHovered && (
                    <motion.span
                      layoutId="nav-liquid-flow"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 -z-10 rounded-full border border-primary/25 bg-gradient-to-r from-primary/15 via-secondary/15 to-primary/20 animate-gradient backdrop-blur-md shadow-[0_2px_14px_rgba(255,107,0,0.2),inset_0_1px_1px_rgba(255,255,255,0.9)]"
                    />
                  )}
                  <span className="relative z-10">{link.label}</span>
                </a>
              );
            })}
          </nav>

          {/* CTA + Mobile Toggle */}
          <div className="flex items-center gap-3">
            <a
              href="/login"
              className="hidden items-center gap-2 rounded-full border border-white/85 bg-white/75 px-5 py-2.5 text-sm font-semibold text-foreground backdrop-blur-xl shadow-[0_4px_16px_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.9)] transition-all duration-300 hover:border-foreground hover:bg-foreground hover:text-white md:flex"
            >
              <LogIn className="h-4 w-4" />
              Sign In
            </a>
            <motion.a
              href="/register"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              className="hidden items-center gap-2 rounded-full border border-primary/50 bg-gradient-to-r from-primary to-secondary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-[0_0_20px_rgba(255,107,0,0.35),inset_0_1px_0_rgba(255,255,255,0.3)] transition-all duration-300 hover:bg-none hover:bg-foreground hover:border-primary/70 hover:text-white hover:shadow-[0_0_26px_rgba(255,107,0,0.45)] md:flex"
            >
              <Fingerprint className="h-4 w-4" />
              Get Started
            </motion.a>

            <button
              onClick={() => setMobileOpen((v) => !v)}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground md:hidden"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </motion.header>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-40 bg-background/95 backdrop-blur-xl md:hidden"
          >
            <motion.nav
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.35, delay: 0.1 }}
              className="flex flex-col items-center justify-center gap-6 h-full"
            >
              {navLinks.map((link, i) => (
                <motion.a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.15 + i * 0.07 }}
                  className="text-2xl font-semibold text-foreground/85 transition-colors hover:text-primary"
                >
                  {link.label}
                </motion.a>
              ))}
              <motion.a
                href="/login"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.38 }}
                className="text-2xl font-semibold text-foreground/85 transition-colors hover:text-primary"
              >
                Sign In
              </motion.a>
              <motion.a
                href="/register"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.45 }}
                className="mt-4 flex items-center gap-2 rounded-full border border-primary/50 bg-gradient-to-r from-primary to-secondary px-8 py-3 text-base font-semibold text-primary-foreground shadow-[0_0_20px_rgba(255,107,0,0.35),inset_0_1px_0_rgba(255,255,255,0.3)] transition-all duration-300 hover:bg-none hover:bg-foreground hover:border-primary/70 hover:text-white hover:shadow-[0_0_26px_rgba(255,107,0,0.45)]"
              >
                <Fingerprint className="h-5 w-5" />
                Get Started
              </motion.a>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
