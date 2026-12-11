"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import {
  Fingerprint,
  ShieldCheck,
  ShieldAlert,
  Copy,
  Check,
  Loader2,
  Link2,
  KeyRound,
  Globe,
  Clock,
  RefreshCw,
  ExternalLink,
  Info,
  Zap,
} from "lucide-react";
import toast from "react-hot-toast";
import Sidebar from "@/frontend/components/layout/Sidebar";
import TopHeader from "@/frontend/components/layout/TopHeader";
import api from "@/lib/api";

// ── Types ─────────────────────────────────────────────────────────────────────

interface DIDRecord {
  did: string;
  method: string;
  network: string;
  publicKeyHex: string;
  publicKeyFingerprint: string;
  algorithm: string;
  verified: boolean;
  verifiedAt: string | null;
  blockchain: {
    tx: string | null;
    network: string | null;
    explorerUrl: string | null;
  };
  createdAt: string;
}

interface Props {
  user: SupabaseUser;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function truncate(str: string, start = 24, end = 12): string {
  if (str.length <= start + end + 3) return str;
  return `${str.slice(0, start)}...${str.slice(-end)}`;
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ── Status Badge Component ────────────────────────────────────────────────────

function VerifiedBadge({ verified }: { verified: boolean }) {
  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
        verified
          ? "bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/25"
          : "bg-amber-500/10 text-amber-600 ring-1 ring-amber-500/25"
      }`}
    >
      {verified ? (
        <>
          <ShieldCheck className="h-3.5 w-3.5" />
          Verified
        </>
      ) : (
        <>
          <ShieldAlert className="h-3.5 w-3.5" />
          Unverified
        </>
      )}
    </motion.div>
  );
}

// ── Copy Button ───────────────────────────────────────────────────────────────

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  return (
    <button
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground ring-1 ring-border transition-all hover:bg-primary/5 hover:text-primary hover:ring-primary/25"
    >
      <AnimatePresence mode="wait">
        {copied ? (
          <motion.span key="check" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="flex items-center gap-1.5 text-emerald-600">
            <Check className="h-3.5 w-3.5" /> Copied!
          </motion.span>
        ) : (
          <motion.span key="copy" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="flex items-center gap-1.5">
            <Copy className="h-3.5 w-3.5" /> {label}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

// ── Info Row ──────────────────────────────────────────────────────────────────

function InfoRow({
  icon: Icon,
  label,
  value,
  mono = false,
  action,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  mono?: boolean;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 border-b border-border last:border-0">
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/8 ring-1 ring-primary/15">
          <Icon className="h-4 w-4 text-primary" />
        </div>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className={`mt-0.5 text-sm font-medium text-foreground break-all ${mono ? "font-mono" : ""}`}>
            {value}
          </p>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function IdentityContent({ user }: Props) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [didRecord, setDidRecord] = useState<DIDRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [hasExistingDID, setHasExistingDID] = useState(false);

  // ── Fetch DID on mount ────────────────────────────────────────────────────

  const fetchDID = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.did.get() as any;
      setDidRecord(res.did);
      setHasExistingDID(true);
    } catch (err: any) {
      // 404 = user has no DID yet — that's fine
      if (err?.message?.includes("404") || err?.message?.includes("No DID found")) {
        setHasExistingDID(false);
        setDidRecord(null);
      } else {
        console.error("[DID] fetch error:", err);
        toast.error("Failed to load identity data");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDID();
  }, [fetchDID]);

  // ── Create DID ────────────────────────────────────────────────────────────

  const handleCreateDID = async () => {
    setCreating(true);
    try {
      const res = await api.did.create() as any;
      setDidRecord(res.did);
      setHasExistingDID(true);
      toast.success("🎉 Decentralized Identity created!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to create DID");
    } finally {
      setCreating(false);
    }
  };

  // ── Verify DID ────────────────────────────────────────────────────────────

  const handleVerifyDID = async () => {
    setVerifying(true);
    try {
      const res = await api.did.verify() as any;
      if (res.success) {
        toast.success("✅ Identity verified successfully!");
        await fetchDID(); // Refresh to show updated status
      }
    } catch (err: any) {
      toast.error(err?.message || "Verification failed");
    } finally {
      setVerifying(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-background">
      {/* Background */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_50%_0%,rgba(255,107,0,0.04),transparent_70%)]" />
        <div className="cyber-grid absolute inset-0 opacity-10" />
        {/* Fingerprint pulse animation */}
        <motion.div
          animate={{ scale: [1, 1.05, 1], opacity: [0.03, 0.06, 0.03] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="absolute left-1/2 top-1/4 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary"
          style={{ filter: "blur(80px)" }}
        />
      </div>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Sidebar />
      </div>

      {/* Main Content */}
      <div className="flex flex-col lg:pl-64 relative z-10 min-h-screen">
        <TopHeader user={user} onMenuClick={() => setSidebarOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-4xl space-y-6"
          >
            {/* Page Header */}
            <div>
              <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
                Decentralized Identity
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Your unique, cryptographically verifiable self-sovereign identity on ScanRadar.
              </p>
            </div>

            {/* Loading State */}
            {loading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="glass rounded-2xl p-12 text-center"
              >
                <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
                <p className="mt-3 text-sm text-muted-foreground">Loading your identity…</p>
              </motion.div>
            )}

            {/* No DID yet — CTA */}
            {!loading && !hasExistingDID && (
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
                className="glass rounded-2xl p-8 text-center"
              >
                <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 ring-2 ring-primary/20">
                  <Fingerprint className="h-10 w-10 text-primary" />
                </div>
                <h2 className="text-xl font-bold text-foreground">
                  No Decentralized Identity Yet
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                  Create your unique DID to establish a cryptographically verifiable identity
                  on ScanRadar. Your identity is tied to your account and backed by Ed25519 cryptography.
                </p>

                {/* What you get */}
                <div className="mx-auto mt-6 grid max-w-md gap-3 text-left sm:grid-cols-2">
                  {[
                    { icon: KeyRound,    text: "Ed25519 key pair" },
                    { icon: ShieldCheck, text: "Cryptographic proof" },
                    { icon: Globe,       text: "Globally unique DID" },
                    { icon: Zap,         text: "Instant verification" },
                  ].map(({ icon: Icon, text }) => (
                    <div key={text} className="flex items-center gap-2 rounded-xl bg-primary/5 px-3 py-2 ring-1 ring-primary/10">
                      <Icon className="h-4 w-4 text-primary shrink-0" />
                      <span className="text-xs font-medium text-foreground">{text}</span>
                    </div>
                  ))}
                </div>

                <button
                  id="create-did-btn"
                  onClick={handleCreateDID}
                  disabled={creating}
                  className="mt-8 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-secondary px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-primary/20 transition-all hover:scale-105 hover:shadow-primary/30 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {creating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating Identity…
                    </>
                  ) : (
                    <>
                      <Fingerprint className="h-4 w-4" />
                      Create My Identity
                    </>
                  )}
                </button>
              </motion.div>
            )}

            {/* DID Card — when DID exists */}
            {!loading && hasExistingDID && didRecord && (
              <div className="space-y-6">
                {/* Primary DID Card */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  className="glass rounded-2xl overflow-hidden"
                >
                  {/* Card header gradient bar */}
                  <div className="h-1 w-full bg-gradient-to-r from-primary via-secondary to-primary bg-[length:200%_100%] animate-gradient" />

                  <div className="p-6 sm:p-8">
                    {/* DID identifier + status */}
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex items-start gap-4">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 ring-2 ring-primary/20">
                          <Fingerprint className="h-7 w-7 text-primary" />
                        </div>
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                            Your Decentralized Identifier
                          </p>
                          <p className="mt-1 font-mono text-sm font-semibold text-foreground break-all">
                            {didRecord.did}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <VerifiedBadge verified={didRecord.verified} />
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <CopyButton text={didRecord.did} label="Copy DID" />

                      {!didRecord.verified && (
                        <button
                          id="verify-did-btn"
                          onClick={handleVerifyDID}
                          disabled={verifying}
                          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white shadow-md shadow-primary/20 transition-all hover:bg-primary/90 hover:scale-105 disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          {verifying ? (
                            <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Verifying…</>
                          ) : (
                            <><ShieldCheck className="h-3.5 w-3.5" /> Verify Identity</>
                          )}
                        </button>
                      )}

                      <button
                        onClick={fetchDID}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground ring-1 ring-border transition-all hover:bg-primary/5 hover:text-primary hover:ring-primary/25"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Refresh
                      </button>
                    </div>
                  </div>
                </motion.div>

                {/* Details Card */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1, duration: 0.4 }}
                  className="glass rounded-2xl p-6 sm:p-8"
                >
                  <h3 className="text-base font-semibold text-foreground mb-1">Identity Details</h3>
                  <p className="text-xs text-muted-foreground mb-4">
                    Cryptographic metadata associated with your DID.
                  </p>

                  <div className="divide-y divide-border">
                    <InfoRow
                      icon={KeyRound}
                      label="Algorithm"
                      value={`${didRecord.algorithm} (Ed25519)`}
                    />
                    <InfoRow
                      icon={Link2}
                      label="Public Key Fingerprint (SHA-256)"
                      value={truncate(didRecord.publicKeyFingerprint, 20, 10)}
                      mono
                      action={<CopyButton text={didRecord.publicKeyFingerprint} label="Copy" />}
                    />
                    <InfoRow
                      icon={KeyRound}
                      label="Public Key (SPKI/DER hex, truncated)"
                      value={truncate(didRecord.publicKeyHex, 28, 12)}
                      mono
                      action={<CopyButton text={didRecord.publicKeyHex} label="Copy full key" />}
                    />
                    <InfoRow
                      icon={Globe}
                      label="DID Method"
                      value={didRecord.method}
                    />
                    <InfoRow
                      icon={Clock}
                      label="Created"
                      value={formatDate(didRecord.createdAt)}
                    />
                    {didRecord.verified && (
                      <InfoRow
                        icon={ShieldCheck}
                        label="Verified At"
                        value={formatDate(didRecord.verifiedAt)}
                      />
                    )}
                  </div>
                </motion.div>

                {/* Blockchain Card */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, duration: 0.4 }}
                  className="glass rounded-2xl p-6 sm:p-8"
                >
                  <h3 className="text-base font-semibold text-foreground mb-1">Blockchain Record</h3>
                  <p className="text-xs text-muted-foreground mb-4">
                    On-chain registration status on Polygon network.
                  </p>

                  {didRecord.blockchain.tx ? (
                    <div className="space-y-3">
                      <InfoRow
                        icon={Globe}
                        label="Network"
                        value={didRecord.blockchain.network ?? "Polygon Amoy"}
                      />
                      <InfoRow
                        icon={Link2}
                        label="Transaction Hash"
                        value={truncate(didRecord.blockchain.tx, 20, 10)}
                        mono
                        action={
                          didRecord.blockchain.explorerUrl ? (
                            <a
                              href={didRecord.blockchain.explorerUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-primary ring-1 ring-primary/25 transition-all hover:bg-primary/5"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              View on PolygonScan
                            </a>
                          ) : undefined
                        }
                      />
                    </div>
                  ) : (
                    <div className="flex items-start gap-3 rounded-xl bg-muted/50 p-4 ring-1 ring-border">
                      <Info className="h-4 w-4 shrink-0 text-muted-foreground mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-foreground">Off-chain mode</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Your DID is verified off-chain. Blockchain registration can be enabled
                          by configuring <code className="font-mono text-primary">ENABLE_BLOCKCHAIN=true</code> in
                          the backend environment and providing a funded Polygon wallet.
                        </p>
                      </div>
                    </div>
                  )}
                </motion.div>

                {/* Security Tips Card */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.4 }}
                  className="glass rounded-2xl p-6 sm:p-8"
                >
                  <h3 className="text-base font-semibold text-foreground mb-4">
                    What is a Decentralized Identity?
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {[
                      {
                        icon: Fingerprint,
                        title: "Self-Sovereign",
                        desc: "Your DID belongs only to you. It is tied to your account's cryptographic key pair, not to any central authority.",
                      },
                      {
                        icon: ShieldCheck,
                        title: "Cryptographically Secure",
                        desc: "Backed by Ed25519 — the same elliptic-curve algorithm used in SSH and modern TLS certificates.",
                      },
                      {
                        icon: KeyRound,
                        title: "Privacy-Preserving",
                        desc: "Your private key is never stored. Only the public key fingerprint is saved, so no one can impersonate you.",
                      },
                      {
                        icon: Globe,
                        title: "Globally Unique",
                        desc: "Your DID follows the W3C DID specification format and is globally unique across the ScanRadar network.",
                      },
                    ].map(({ icon: Icon, title, desc }) => (
                      <div
                        key={title}
                        className="flex gap-3 rounded-xl bg-primary/4 p-4 ring-1 ring-primary/10"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                          <Icon className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-foreground">{title}</p>
                          <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              </div>
            )}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
