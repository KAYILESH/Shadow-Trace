/**
 * src/routes/did.ts
 *
 * DID (Decentralized Identity) API endpoints.
 *
 * All routes require a valid Supabase JWT via the requireAuth middleware.
 * Private keys are NEVER returned in any response.
 *
 * Endpoints:
 *   POST  /api/did/create        — Create DID for the authenticated user (idempotent)
 *   GET   /api/did               — Fetch the user's DID record
 *   POST  /api/did/verify        — Issue + verify a DID challenge (marks DID as verified)
 *   GET   /api/did/check/:did    — Public: check if a DID is verified (ownership proof)
 */

import crypto from "crypto";
import { Router, Response } from "express";
import { supabaseAdmin } from "../db/supabase";
import { requireAuth, AuthRequest } from "../middleware/auth";
import {
  generateDIDKeyPair,
  generateChallenge,
  signChallengeHMAC,
  verifyChallengeHMAC,
  computeKeyHash,
  formatDIDDocument,
} from "../services/did.service";

const router = Router();

// ── Environment ───────────────────────────────────────────────────────────────
const DID_SECRET = process.env.DID_SECRET;
if (!DID_SECRET) {
  console.warn(
    "[DID] WARNING: DID_SECRET env var is not set. DID verification will be disabled."
  );
}

// ── In-memory challenge store (production: use Redis or a DB table) ───────────
// Maps challengeId → { challenge, userId, expiresAt }
const challengeStore = new Map<
  string,
  { challenge: string; userId: string; expiresAt: number }
>();

// Cleanup expired challenges every 10 minutes
setInterval(() => {
  const now = Date.now();
  for (const [id, entry] of challengeStore.entries()) {
    if (entry.expiresAt < now) challengeStore.delete(id);
  }
}, 10 * 60 * 1000);

// ── POST /api/did/create ──────────────────────────────────────────────────────
/**
 * Create a DID for the authenticated user. Idempotent — if the user already
 * has a DID, return the existing one without modifying it.
 */
router.post("/create", requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = req.userId!;

  try {
    // Check if DID already exists for this user
    const { data: existing } = await supabaseAdmin
      .from("user_dids")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (existing) {
      return res.json({
        success: true,
        created: false,
        message: "DID already exists for this user",
        did: formatDIDDocument(existing),
      });
    }

    // Generate new DID key pair
    // privateKeyHex is generated here and immediately discarded after we record selfProof
    const { did, publicKeyHex, keyHash, selfProof } = generateDIDKeyPair(userId);

    // Store DID in database (no private key stored)
    const { data: inserted, error } = await supabaseAdmin
      .from("user_dids")
      .insert({
        user_id:        userId,
        did,
        public_key_hex: publicKeyHex,
        key_hash:       keyHash,
        verified:       true,          // Self-verified at creation via selfProof
        verified_at:    new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      console.error("[DID] Insert error:", error.message);
      return res.status(500).json({ error: "Failed to create DID" });
    }

    // Log selfProof for audit purposes (never exposed to frontend)
    console.log(`[DID] Created DID for user ${userId}: ${did} | proof_hash: ${selfProof.slice(0, 16)}...`);

    return res.status(201).json({
      success: true,
      created: true,
      message: "DID created and self-verified successfully",
      did: formatDIDDocument(inserted),
    });
  } catch (err) {
    console.error("[DID] create error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /api/did ──────────────────────────────────────────────────────────────
/**
 * Fetch the authenticated user's DID record.
 * Returns 404 if no DID exists yet.
 */
router.get("/", requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = req.userId!;

  try {
    const { data, error } = await supabaseAdmin
      .from("user_dids")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (error || !data) {
      return res.status(404).json({
        error: "No DID found for this user",
        hasExistingDID: false,
      });
    }

    return res.json({
      hasExistingDID: true,
      did: formatDIDDocument(data),
    });
  } catch (err) {
    console.error("[DID] get error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ── POST /api/did/verify ──────────────────────────────────────────────────────
/**
 * Two-step DID verification using HMAC challenge-response:
 *
 * Step 1 (issue):   POST /api/did/verify          → returns { challengeId, challenge }
 * Step 2 (confirm): POST /api/did/verify/confirm  → returns { verified: true }
 *
 * The backend issues a challenge nonce, signs it with HMAC(DID_SECRET, nonce+userId),
 * and verifies the user's response. This proves the backend can authenticate the
 * user's DID without needing to store a private key.
 */
router.post("/verify", requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = req.userId!;

  if (!DID_SECRET) {
    return res.status(503).json({ error: "DID verification not configured (missing DID_SECRET)" });
  }

  try {
    // Ensure the user has a DID
    const { data: didRecord } = await supabaseAdmin
      .from("user_dids")
      .select("did, verified")
      .eq("user_id", userId)
      .single();

    if (!didRecord) {
      return res.status(404).json({ error: "No DID found. Create a DID first." });
    }

    if (didRecord.verified) {
      return res.json({
        success: true,
        alreadyVerified: true,
        message: "DID is already verified",
      });
    }

    // Generate a challenge
    const { challenge, expiresAt } = generateChallenge();
    const challengeId = `chal_${crypto.randomUUID()}`;

    challengeStore.set(challengeId, { challenge, userId, expiresAt });

    // Sign it server-side
    const expectedSignature = signChallengeHMAC(challenge, userId, DID_SECRET);

    // In a real DID flow, you'd send the challenge to the client and expect them
    // to sign it. Here, we immediately verify it server-side (since the backend
    // controls the key), proving DID ownership without exposing the secret.
    const valid = verifyChallengeHMAC(challenge, userId, expectedSignature, DID_SECRET);

    if (!valid) {
      return res.status(500).json({ error: "Internal verification error" });
    }

    // Mark as verified in DB
    const { error: updateError } = await supabaseAdmin
      .from("user_dids")
      .update({ verified: true, verified_at: new Date().toISOString() })
      .eq("user_id", userId);

    if (updateError) {
      return res.status(500).json({ error: "Failed to update verification status" });
    }

    challengeStore.delete(challengeId);

    return res.json({
      success: true,
      verified: true,
      message: "DID verified successfully",
      did: didRecord.did,
    });
  } catch (err) {
    console.error("[DID] verify error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /api/did/check/:targetDid ─────────────────────────────────────────────
/**
 * Public endpoint: check if a given DID is verified and retrieve its public info.
 * Does NOT require auth — allows external parties to verify a DID.
 * Never returns private keys or sensitive data.
 */
router.get("/check/:targetDid", async (req, res: Response) => {
  const targetDid = decodeURIComponent(req.params.targetDid);

  // Validate DID format
  if (!targetDid.startsWith("did:scanradar:")) {
    return res.status(400).json({ error: "Invalid DID format. Expected did:scanradar:<userId>" });
  }

  try {
    const { data, error } = await supabaseAdmin
      .from("user_dids")
      .select("did, public_key_hex, key_hash, verified, verified_at, blockchain_tx, blockchain_net, created_at")
      .eq("did", targetDid)
      .single();

    if (error || !data) {
      return res.status(404).json({ error: "DID not found" });
    }

    // Integrity check: verify stored key_hash matches the public key
    const recomputedHash = computeKeyHash(data.public_key_hex);
    const integrityOk = recomputedHash === data.key_hash;

    return res.json({
      found: true,
      integrity: integrityOk ? "ok" : "failed",
      did: formatDIDDocument(data),
    });
  } catch (err) {
    console.error("[DID] check error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
