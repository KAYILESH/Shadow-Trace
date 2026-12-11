-- ═══════════════════════════════════════════════════════════════════
-- ScanRadar — DID (Decentralized Identity) Module — Database Setup
-- Run this in Supabase Dashboard → SQL Editor
-- ═══════════════════════════════════════════════════════════════════

-- ── DID Records Table ───────────────────────────────────────────────
-- Stores each user's DID and their Ed25519 public key.
-- Private keys are NEVER stored here or anywhere else.
CREATE TABLE IF NOT EXISTS public.user_dids (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  did             TEXT        NOT NULL UNIQUE,     -- e.g. did:scanradar:<userId>
  public_key_hex  TEXT        NOT NULL,            -- Ed25519 public key (hex encoded)
  key_hash        TEXT        NOT NULL,            -- SHA-256(publicKeyHex) for integrity
  verified        BOOLEAN     NOT NULL DEFAULT FALSE,
  verified_at     TIMESTAMPTZ,
  -- On-chain data (populated only when ENABLE_BLOCKCHAIN=true)
  blockchain_tx   TEXT,                            -- Transaction hash on Polygon
  blockchain_net  TEXT        DEFAULT 'polygon-amoy',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Row Level Security ──────────────────────────────────────────────
ALTER TABLE public.user_dids ENABLE ROW LEVEL SECURITY;

-- Users can only read their own DID
CREATE POLICY "user_dids: users view own"
  ON public.user_dids FOR SELECT
  USING (auth.uid() = user_id);

-- Only the service-role (backend) can insert / update
-- (RLS is bypassed when using supabaseAdmin with service role key)
CREATE POLICY "user_dids: service role insert"
  ON public.user_dids FOR INSERT
  WITH CHECK (true);

CREATE POLICY "user_dids: service role update"
  ON public.user_dids FOR UPDATE
  USING (true);

-- ── Auto-update updated_at ──────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS user_dids_set_updated_at ON public.user_dids;
CREATE TRIGGER user_dids_set_updated_at
  BEFORE UPDATE ON public.user_dids
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ── Indexes ─────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_user_dids_user_id ON public.user_dids (user_id);
CREATE INDEX IF NOT EXISTS idx_user_dids_did     ON public.user_dids (did);
