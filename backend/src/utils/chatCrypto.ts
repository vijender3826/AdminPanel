import crypto from "crypto";

export interface EncryptedChatPayload {
  v: 1;
  alg: "aes-256-gcm";
  iv: string;
  tag: string;
  data: string;
}

const SECRET =
  process.env.CHAT_MESSAGE_SECRET ||
  process.env.CHAT_ENCRYPTION_SECRET ||
  process.env.CHAT_SECRET ||
  "";

const createKey = (): Buffer | null => {
  const secret = SECRET.trim();
  if (!secret) return null;
  return crypto.createHash("sha256").update(secret).digest();
};

export const isChatEncryptionEnabled = (): boolean => !!createKey();

export const encryptChatPayload = (payload: unknown): string => {
  const key = createKey();
  const json = JSON.stringify(payload ?? {});

  if (!key) {
    return json;
  }

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(json, "utf8"),
    cipher.final(),
  ]);

  const wrapper: EncryptedChatPayload = {
    v: 1,
    alg: "aes-256-gcm",
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
    data: encrypted.toString("base64"),
  };

  return JSON.stringify(wrapper);
};

export const decryptChatPayload = <T = any>(payload?: string | null): T => {
  if (!payload) return {} as T;

  const key = createKey();
  if (!key) {
    try {
      return JSON.parse(payload) as T;
    } catch {
      return ({ text: payload } as unknown) as T;
    }
  }

  try {
    const parsed = JSON.parse(payload) as Partial<EncryptedChatPayload> & {
      text?: string;
    };

    if (
      !parsed ||
      parsed.alg !== "aes-256-gcm" ||
      !parsed.iv ||
      !parsed.tag ||
      !parsed.data
    ) {
      return parsed as T;
    }

    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(parsed.iv, "base64"),
    );
    decipher.setAuthTag(Buffer.from(parsed.tag, "base64"));

    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(parsed.data, "base64")),
      decipher.final(),
    ]).toString("utf8");

    return JSON.parse(decrypted) as T;
  } catch {
    try {
      return JSON.parse(payload) as T;
    } catch {
      return ({ text: payload } as unknown) as T;
    }
  }
};

