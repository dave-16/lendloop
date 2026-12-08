// HMAC-SHA256 signing and verification utilities.
// Intended for server-side actions and HTTP actions.

const MAX_TIMESTAMP_AGE_MS = 5 * 60 * 1000;

const encoder = new TextEncoder();

export const HMAC_HEADERS = {
  signature: "x-lendloop-signature",
  timestamp: "x-lendloop-timestamp",
};

type SecretName =
  | "CONVEX_TO_N8N_SECRET"
  | "N8N_TO_CONVEX_SECRET";

// ==================================================
// 1. Retrieve a required environment secret
// ==================================================

export function getRequiredSecret(
  name: SecretName
): string {
  const secret = process.env[name];

  if (!secret || secret.length < 32) {
    throw new Error(
      `Missing or invalid integration secret: ${name}`
    );
  }

  return secret;
}

// ==================================================
// 2. Import HMAC cryptographic key
// ==================================================

async function importHmacKey(
  secret: string
): Promise<CryptoKey> {
  return await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    {
      name: "HMAC",
      hash: "SHA-256",
    },
    false,
    ["sign", "verify"]
  );
}

// ==================================================
// 3. Convert binary signature to hexadecimal
// ==================================================

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((byte) =>
      byte.toString(16).padStart(2, "0")
    )
    .join("");
}

// ==================================================
// 4. Construct the signed message
// ==================================================

function createSigningMessage(
  timestamp: string,
  method: string,
  path: string,
  body: string
): string {
  return [
    timestamp,
    method.toUpperCase(),
    path,
    body,
  ].join("\n");
}

// ==================================================
// 5. Generate HMAC signature
// ==================================================

export async function signPayload(
  secret: string,
  timestamp: string,
  method: string,
  path: string,
  body: string
): Promise<string> {
  const key = await importHmacKey(secret);

  const message = createSigningMessage(
    timestamp,
    method,
    path,
    body
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(message)
  );

  return bytesToHex(
    new Uint8Array(signature)
  );
}

// ==================================================
// 6. Verify HMAC signature and timestamp
// ==================================================

export async function verifyPayload(
  secret: string,
  timestamp: string,
  method: string,
  path: string,
  body: string,
  signature: string
): Promise<boolean> {
  // SHA-256 signatures contain 64 hex characters.
  if (!/^[a-f0-9]{64}$/.test(signature)) {
    return false;
  }

  // Timestamp must contain milliseconds.
  if (!/^\d{13}$/.test(timestamp)) {
    return false;
  }

  const timestampMs = Number(timestamp);

  if (!Number.isSafeInteger(timestampMs)) {
    return false;
  }

  // Reject expired or excessively future-dated requests.
  if (
    Math.abs(Date.now() - timestampMs) >
    MAX_TIMESTAMP_AGE_MS
  ) {
    return false;
  }

  const key = await importHmacKey(secret);

  const message = createSigningMessage(
    timestamp,
    method,
    path,
    body
  );

  const signatureBytes = new Uint8Array(32);

  for (let i = 0; i < signatureBytes.length; i++) {
    signatureBytes[i] = parseInt(
      signature.slice(i * 2, i * 2 + 2),
      16
    );
  }

  return await crypto.subtle.verify(
    "HMAC",
    key,
    signatureBytes,
    encoder.encode(message)
  );
}

// ==================================================
// 7. Generate headers for outgoing requests
// ==================================================

export async function createSignedHeaders(
  secret: string,
  method: string,
  path: string,
  body: string
): Promise<Record<string, string>> {
  const timestamp = Date.now().toString();

  const signature = await signPayload(
    secret,
    timestamp,
    method,
    path,
    body
  );

  return {
    "Content-Type": "application/json",

    [HMAC_HEADERS.timestamp]: timestamp,

    [HMAC_HEADERS.signature]: signature,
  };
}

// ==================================================
// 8. Authenticate an incoming HTTP request
// ==================================================

export async function verifySignedRequest(
  request: Request,
  body: string,
  secret: string
): Promise<boolean> {
  const timestamp = request.headers.get(
    HMAC_HEADERS.timestamp
  );

  const signature = request.headers.get(
    HMAC_HEADERS.signature
  );

  if (!timestamp || !signature) {
    return false;
  }

  const url = new URL(request.url);

  return await verifyPayload(
    secret,
    timestamp,
    request.method,
    url.pathname + url.search,
    body,
    signature
  );
}