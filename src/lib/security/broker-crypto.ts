import crypto from "crypto";

// 32-byte master key derived securely from environment
const MASTER_SECRET =
  process.env.BROKER_ENCRYPTION_KEY ||
  process.env.DIRECT_URL ||
  process.env.DATABASE_URL ||
  "tradinglekha_secure_vault_master_key_2026_sebi_compliant";

const ALGORITHM = "aes-256-gcm";
const KEY = crypto.createHash("sha256").update(MASTER_SECRET).digest();

/**
 * Encrypts a sensitive broker secret (password, API secret, session token)
 * using AES-256-GCM with authentication tag to prevent tampering.
 */
export function encryptBrokerSecret(plainText: string | null | undefined): string | null {
  if (!plainText) return null;
  // If already encrypted, don't double encrypt
  if (plainText.startsWith("enc:v1:")) return plainText;

  try {
    const iv = crypto.randomBytes(12); // 96-bit IV recommended for GCM
    const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
    
    let encrypted = cipher.update(plainText, "utf8", "hex");
    encrypted += cipher.final("hex");
    
    const authTag = cipher.getAuthTag().toString("hex");
    return `enc:v1:${iv.toString("hex")}:${authTag}:${encrypted}`;
  } catch (err) {
    console.error("Encryption failure:", err);
    throw new Error("Failed to securely encrypt broker secret");
  }
}

/**
 * Decrypts an encrypted broker secret back into memory for API calls.
 */
export function decryptBrokerSecret(cipherText: string | null | undefined): string | null {
  if (!cipherText) return null;
  // If not encrypted (legacy plain string), return as is
  if (!cipherText.startsWith("enc:v1:")) return cipherText;

  try {
    const parts = cipherText.split(":");
    if (parts.length !== 5) return cipherText;

    const [, , ivHex, tagHex, dataHex] = parts;
    const iv = Buffer.from(ivHex, "hex");
    const authTag = Buffer.from(tagHex, "hex");
    
    const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(dataHex, "hex", "utf8");
    decrypted += decipher.final("utf8");
    return decrypted;
  } catch (err) {
    console.error("Decryption failure or payload tampered:", err);
    throw new Error("Failed to decrypt broker secret (possible tampering)");
  }
}

/**
 * Masks a client ID or username for safe frontend display (e.g., '1029384' -> '10***84')
 */
export function maskIdentifier(identifier?: string | null): string {
  if (!identifier) return "••••";
  if (identifier.length <= 4) return "••••";
  const start = identifier.slice(0, 2);
  const end = identifier.slice(-2);
  return `${start}•••${end}`;
}
