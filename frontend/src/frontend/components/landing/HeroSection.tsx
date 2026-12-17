"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import {
  Fingerprint,
  ArrowRight,
  ShieldCheck,
  Lock,
  Zap,
} from "lucide-react";
import EdgeBlurMarqueeHero, {
  type EdgeBlurMarqueeImage,
} from "@/components/ui/edge-blur-marquee-hero";

/* ── Marquee visual cards (3 rows, local CORS-safe assets) ── */
const rowImages: EdgeBlurMarqueeImage[][] = [
  [
    { src: "/marquee/card-01.svg", alt: "Breach Radar deep web scan" },
    { src: "/marquee/card-02.svg", alt: "Zero-Knowledge DID identity vault" },
    { src: "/marquee/card-03.svg", alt: "Data brokers exposure removal" },
    { src: "/marquee/card-04.svg", alt: "AI Scam Predict domain guard" },
  ],
  [
    { src: "/marquee/card-05.svg", alt: "Phishing Shield clone detect" },
    { src: "/marquee/card-06.svg", alt: "QR Defense payload inspector" },
    { src: "/marquee/card-07.svg", alt: "Carrier leak check phone privacy" },
    { src: "/marquee/card-08.svg", alt: "Live Risk Index threat score" },
  ],
  [
    { src: "/marquee/card-09.svg", alt: "Credential Watch dark monitor" },
    { src: "/marquee/card-10.svg", alt: "Handle Discovery social footprint" },
    { src: "/marquee/card-11.svg", alt: "Remediation Plan AI advisor" },
    { src: "/marquee/card-12.svg", alt: "Auto Opt-Out takedown ops" },
  ],
];

/* ── Stat badges ── */
const stats = [
  { icon: ShieldCheck, value: "99.9%", label: "Threat Detection" },
  { icon: Lock, value: "256-bit", label: "Encryption" },
  { icon: Zap, value: "<2s", label: "Scan Speed" },
];

export default function HeroSection() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });

  return (
    <section
      ref={ref}
      id="hero"
      className="relative min-h-screen overflow-hidden bg-background"
    >
      <EdgeBlurMarqueeHero
        rowImages={rowImages}
        rows={3}
        directions={["ltr", "rtl", "ltr"]}
        speed={34}
        draggable
        hoverPause
        cardWidth={340}
        cardHeight={240}
        phoneCardWidth={165}
        phoneCardHeight={120}
        cardGap={24}
        rowGap={24}
        radius={22}
        sharp={48}
        curve={88}
        depth={68}
        blur={18}
        stretch={135}
        smear={52}
        rainbow={72}
        wobble={18}
        sideFade={4}
        edgeFade={6}
        backdrop
        backdropShape="oval"
        backdropWidth={74}
        backdropHeight={86}
        backdropSoftness={28}
        backdropOpacity={96}
        backdropBlur={16}
        background="var(--background)"
        backdropColor="var(--background)"
        headline="Erase Your Digital Footprint Before They Find You"
        contentWidth={1120}
        className="min-h-screen pt-24 pb-12"
      >
        {/* ── Existing ScanRadar Hero Content ── */}
        <div className="pointer-events-none mx-auto max-w-5xl text-center">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="mb-8 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs font-medium text-primary backdrop-blur-sm"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            Advanced Cyber Threat Intelligence
          </motion.div>

          {/* Heading */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="mx-auto max-w-4xl text-4xl font-extrabold leading-[1.1] tracking-tight text-foreground sm:text-5xl md:text-6xl lg:text-7xl"
          >
            Erase Your{" "}
            <span className="text-gradient-primary">Digital Footprint</span>
            <br />
            <span className="text-foreground/85">Before They Find You</span>
          </motion.h1>

          {/* Sub-heading */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-foreground/75 sm:text-lg"
          >
            ScanRadar scans the deep web, data brokers, and social platforms to find
            and eliminate your exposed personal information — keeping your identity invisible.
          </motion.p>

          {/* CTA buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.7, delay: 0.45 }}
            className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center"
          >
            <motion.a
              href="/login"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              className="pointer-events-auto group relative inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-primary to-[#FF3300] px-8 py-3.5 text-sm font-semibold text-primary-foreground shadow-xl shadow-primary/25 transition-shadow duration-300 hover:shadow-primary/40"
            >
              <Fingerprint className="h-4 w-4" />
              Start Scan
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </motion.a>

            <motion.a
              href="/login"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/70 backdrop-blur-md px-8 py-3.5 text-sm font-semibold text-foreground transition-all duration-300 hover:border-primary/30 hover:bg-primary/5 hover:text-primary"
            >
              See How It Works
            </motion.a>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.7, delay: 0.6 }}
            className="mx-auto mt-14 grid max-w-2xl grid-cols-3 gap-4 sm:gap-8"
          >
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="pointer-events-auto glass flex flex-col items-center gap-2 rounded-2xl p-4 sm:p-6 transition-all duration-300 hover:glow-primary"
              >
                <stat.icon className="h-5 w-5 text-primary" />
                <span className="text-xl font-bold text-foreground sm:text-2xl">
                  {stat.value}
                </span>
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground sm:text-xs">
                  {stat.label}
                </span>
              </div>
            ))}
          </motion.div>

          {/* Scroll indicator */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={inView ? { opacity: 1 } : {}}
            transition={{ delay: 1.2, duration: 0.8 }}
            className="mt-12 flex flex-col items-center gap-2"
          >
            <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
              Scroll to explore
            </span>
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="h-8 w-5 rounded-full border border-black/10 flex items-start justify-center pt-1.5"
            >
              <div className="h-1.5 w-1 rounded-full bg-primary" />
            </motion.div>
          </motion.div>
        </div>
      </EdgeBlurMarqueeHero>
    </section>
  );
}
