function base64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export async function serviceAccessToken(env, fetcher = fetch) {
  if (env.FIREBASE_EMULATOR_MODE === "true") {
    if (!/^demo-[a-z0-9-]+$/.test(env.FIREBASE_PROJECT_ID)) throw new Error("Invalid emulator project.");
    return "owner";
  }
  if (!env.GOOGLE_SERVICE_ACCOUNT) throw new Error("Service account is not configured.");
  let credential;
  try {
    credential = JSON.parse(env.GOOGLE_SERVICE_ACCOUNT);
  } catch {
    throw new Error("Invalid service account configuration.");
  }
  if (credential.project_id !== env.FIREBASE_PROJECT_ID ||
      typeof credential.client_email !== "string" || !credential.client_email ||
      typeof credential.private_key !== "string" || !credential.private_key ||
      credential.token_uri !== "https://oauth2.googleapis.com/token") {
    throw new Error("Invalid service account configuration.");
  }
  const pem = credential.private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, "");
  const privateKey = Uint8Array.from(atob(pem), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", privateKey, {
    name: "RSASSA-PKCS1-v1_5", hash: "SHA-256"
  }, false, ["sign"]);
  const now = Math.floor(Date.now() / 1000);
  const encode = value => base64url(new TextEncoder().encode(JSON.stringify(value)));
  const unsigned = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
    iss: credential.client_email,
    scope: "https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/identitytoolkit",
    aud: credential.token_uri,
    iat: now,
    exp: now + 3600
  })}`;
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
  const response = await fetcher(credential.token_uri, {
    method: "POST",
    signal: AbortSignal.timeout(20000),
    redirect: "manual",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${base64url(new Uint8Array(signature))}`
    })
  });
  if (!response.ok) throw new Error(`Google service authentication failed (HTTP ${response.status}).`);
  const data = await response.json();
  if (typeof data.access_token !== "string" || !data.access_token) throw new Error("Invalid Google authentication response.");
  return data.access_token;
}

export { base64url };
