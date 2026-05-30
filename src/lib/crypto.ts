import crypto from "crypto";

const ALGORITHM = "aes-256-cbc";
const ENCRYPTION_KEY = Buffer.from(
  (process.env.JWT_SECRET || "super-secret-jwt-key-change-in-production").substring(0, 32).padEnd(32, "0")
);
const IV_LENGTH = 16;

export function encryptPassword(text: string): string {
  if (!text) return "";
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString("hex") + ":" + encrypted.toString("hex");
}

export function decryptPassword(text: string | null | undefined): string {
  if (!text) return "";
  try {
    const textParts = text.split(":");
    if (textParts.length < 2) {
      // Not encrypted using hex:hex pattern (it's pre-existing plain text rawPassword)
      return text;
    }
    const ivHex = textParts.shift();
    if (!ivHex) return text;
    const iv = Buffer.from(ivHex, "hex");
    const encryptedText = Buffer.from(textParts.join(":"), "hex");
    const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
  } catch (e) {
    // If it fails (e.g. pre-existing plain text rawPassword), return original text
    return text;
  }
}

export function getFallbackPassword(name: string, email: string): string {
  const cleanName = (name || email.split("@")[0] || "User").split(" ")[0].replace(/[^a-zA-Z]/g, "");
  const capitalized = cleanName.charAt(0).toUpperCase() + cleanName.slice(1).toLowerCase();
  return `${capitalized}Hub2026!`;
}
