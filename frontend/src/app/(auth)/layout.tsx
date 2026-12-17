import type { Metadata } from "next";
import Link from "next/link";
import { Shield } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ScanRadar — Authentication",
  description: "Sign in to ScanRadar to manage your digital footprint.",
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-12">
      {/* Ambient theme glow & subtle refraction grid for liquid glass */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-1/4 h-[28rem] w-[28rem] rounded-full bg-primary/20 blur-[110px]" />
        <div className="absolute -right-24 bottom-1/4 h-[26rem] w-[26rem] rounded-full bg-secondary/15 blur-[110px]" />
        <div className="absolute left-1/2 top-0 h-80 w-[34rem] -translate-x-1/2 rounded-full bg-amber-400/20 blur-[100px]" />
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(15, 23, 42, 0.04) 1px, transparent 1px)",
            backgroundSize: "48px 100%",
          }}
        />
        <div className="cyber-grid absolute inset-0 opacity-70" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Logo */}
        <Link
          href="/"
          className="group mb-8 flex items-center justify-center gap-2.5"
        >
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-white/60 backdrop-blur-md shadow-[inset_0_1px_1px_rgba(255,255,255,0.9),0_4px_12px_rgba(255,107,0,0.12)] ring-1 ring-primary/30 transition-all duration-300 group-hover:ring-primary/60">
            <Shield className="h-5 w-5 text-primary" />
            <div className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-primary animate-pulse" />
          </div>
          <span className="text-xl font-bold text-foreground">
            Scan<span className="text-primary">Radar</span>
          </span>
        </Link>

        {children}
      </div>
    </div>
  );
}
