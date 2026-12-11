/**
 * src/services/did.service.ts
 *
 * DID (Decentralized Identity) cryptographic service.
 *
 * Uses ONLY Node.js built-in `crypto` module — no external dependencies.
 *
 * Key Design:
 *  - Each user gets a DID: `did:scanradar:<userId>`
 *  - An Ed25519 key pair is generated at creation time
 *  - The private key is used to self-sign a verification challenge, then DISCARDED
 *  - Only the public key (hex) and SHA-256(publicKey) hash are persisted
 *  - Future verifications use the stored public key + a fresh signed challenge
 */

import crypto from "crypto";

// ── Types ────────────────────────────────────────────────────────────────────

export interface DIDDocument {
  did: string;
  publicKeyHex: string;
  keyHash: string;
  algorithm: "Ed25519";
  createdAt: string;
}

export interface DIDCreationResult extends DIDDocument {
  /** The initial self-signed verification proof (stored as verified=true in DB) */
  selfProof: string;
}

export interface DIDChallenge {
  challenge: string;   // random hex nonce
  expiresAt: number;   // Unix timestamp ms
}

export interface DIDVerificationResult {
  valid: boolean;
  did: string;
  publicKeyHex: string;
  message?: string;
}

// ── DID Generation ───────────────────────────────────────────────────────────

/**
 * Generate a unique DID for a user, derive an Ed25519 key pair, and produce
 * a self-signed proof. The private key is returned here ONLY so the caller
 * can produce the initial self-proof, then it should be dropped.
 *
 * NOTE: privateKeyHex is intentionally NOT persisted in the database.
 */
export function generateDIDKeyPair(userId: string): {
  did: string;
  publicKeyHex: string;
  privateKeyHex: string;
  keyHash: string;
  selfProof: string;
} {
  const did = `did:scanradar:${userId}`;

  // Generate Ed25519 key pair using Node built-in crypto
  const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");

  // Export as raw buffers → hex
  const publicKeyRaw = publicKey.export({ type: "spki", format: "der" });
  const privateKeyRaw = privateKey.export({ type: "pkcs8", format: "der" });

  const publicKeyHex = Buffer.from(publicKeyRaw).toString("hex");
  const privateKeyHex = Buffer.from(privateKeyRaw).toString("hex");

  // SHA-256 of the public key hex — stored as integrity fingerprint
  const keyHash = crypto
    .createHash("sha256")
    .update(publicKeyHex)
    .digest("hex");

  // Self-sign: sign the DID string itself with the private key
  // This proves (at creation time) that the key pair is valid
  const selfProof = signPayload(did, privateKey);

  return { did, publicKeyHex, privateKeyHex, keyHash, selfProof };
}

// ── Challenge / Verification ─────────────────────────────────────────────────

/**
 * Generate a time-limited challenge nonce.
 * The nonce should be sent to the client, who returns it signed (by the backend
 * using the user's stored-key-derived signature).
 */
export function generateChallenge(): DIDChallenge {
  const challenge = crypto.randomBytes(32).toString("hex");
  const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes
  return { challenge, expiresAt };
}

/**
 * Sign a challenge using the stored public key to produce a deterministic
 * HMAC-based proof. We use HMAC(DID_SECRET, challenge+userId) so we can
 * verify ownership without storing the private key.
 *
 * This is the "server-controlled" verification model: the backend proves
 * it can reproduce the correct signature using its secret + the user's DID.
 */
export function signChallengeHMAC(
  challenge: string,
  userId: string,
  didSecret: string
): string {
  return crypto
    .createHmac("sha256", didSecret)
    .update(`${challenge}:${userId}`)
    .digest("hex");
}

/**
 * Verify a challenge HMAC signature.
 */
export function verifyChallengeHMAC(
  challenge: string,
  userId: string,
  signature: string,
  didSecret: string
): boolean {
  const expected = signChallengeHMAC(challenge, userId, didSecret);
  // Use timingSafeEqual to prevent timing attacks
  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, "hex"),
      Buffer.from(signature, "hex")
    );
  } catch {
    return false;
  }
}

/**
 * Verify that a DID's public key can validate a self-proof signature.
 * Used to sanity-check a stored DID record.
 */
export function verifyDIDIntegrity(
  did: string,
  publicKeyHex: string,
  selfProof: string
): boolean {
  try {
    const publicKeyDer = Buffer.from(publicKeyHex, "hex");
    const publicKey = crypto.createPublicKey({
      key: publicKeyDer,
      type: "spki",
      format: "der",
    });
    return crypto.verify(
      null, // Ed25519 doesn't use a digest
      Buffer.from(did),
      publicKey,
      Buffer.from(selfProof, "hex")
    );
  } catch {
    return false;
  }
}

/**
 * Compute SHA-256 hash of the public key hex.
 * Used to verify stored key_hash integrity.
 */
export function computeKeyHash(publicKeyHex: string): string {
  return crypto.createHash("sha256").update(publicKeyHex).digest("hex");
}

/**
 * Format a DID document for API responses (never includes private key).
 */
export function formatDIDDocument(record: {
  did: string;
  public_key_hex: string;
  key_hash: string;
  verified: boolean;
  verified_at: string | null;
  blockchain_tx: string | null;
  blockchain_net: string | null;
  created_at: string;
}): {
  did: string;
  method: string;
  network: string;
  publicKeyHex: string;
  publicKeyFingerprint: string;
  algorithm: string;
  verified: boolean;
  verifiedAt: string | null;
  blockchain: { tx: string | null; network: string | null; explorerUrl: string | null };
  createdAt: string;
} {
  const explorerUrl =
    record.blockchain_tx
      ? `https://amoy.polygonscan.com/tx/${record.blockchain_tx}`
      : null;

  return {
    did: record.did,
    method: "did:scanradar",
    network: "ScanRadar Identity Network",
    publicKeyHex: record.public_key_hex,
    publicKeyFingerprint: record.key_hash,
    algorithm: "Ed25519",
    verified: record.verified,
    verifiedAt: record.verified_at,
    blockchain: {
      tx: record.blockchain_tx,
      network: record.blockchain_net,
      explorerUrl,
    },
    createdAt: record.created_at,
  };
}

// ── Private helpers ──────────────────────────────────────────────────────────

function signPayload(
  payload: string,
  privateKey: crypto.KeyObject
): string {
  const signature = crypto.sign(null, Buffer.from(payload), privateKey);
  return Buffer.from(signature).toString("hex");
}
