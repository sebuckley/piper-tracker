function encodeValue(value) {
  if (value === null) return { nullValue: null };
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "boolean") return { booleanValue: value };
  if (Number.isSafeInteger(value)) return { integerValue: String(value) };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encodeValue) } };
  if (typeof value === "object") return { mapValue: { fields: encodeFields(value) } };
  throw new Error("Unsupported Firestore field.");
}

function encodeFields(data) {
  return Object.fromEntries(Object.entries(data).map(([name, value]) => [name, encodeValue(value)]));
}

function decodeValue(value) {
  if ("stringValue" in value) return value.stringValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("booleanValue" in value) return value.booleanValue;
  if ("nullValue" in value) return null;
  if ("arrayValue" in value) return (value.arrayValue.values || []).map(decodeValue);
  if ("mapValue" in value) return decodeFields(value.mapValue.fields || {});
  throw new Error("Unsupported Firestore field.");
}

function decodeFields(fields) {
  return Object.fromEntries(Object.entries(fields).map(([name, value]) => [name, decodeValue(value)]));
}

export class ServiceFirestore {
  constructor(env, token, fetcher = fetch) {
    this.project = env.FIREBASE_PROJECT_ID;
    this.token = token;
    this.fetcher = fetcher;
    const port = Number(env.FIRESTORE_EMULATOR_PORT || 8080);
    if (env.FIREBASE_EMULATOR_MODE === "true" && (!Number.isInteger(port) || port < 1 || port > 65535)) {
      throw new Error("Invalid emulator port.");
    }
    const base = env.FIREBASE_EMULATOR_MODE === "true" ? `http://127.0.0.1:${port}` : "https://firestore.googleapis.com";
    this.root = `projects/${this.project}/databases/(default)/documents`;
    this.url = `${base}/v1/${this.root}`;
  }

  async request(url, options = {}) {
    const fetcher = this.fetcher;
    const response = await fetcher(url, {
      ...options,
      signal: AbortSignal.timeout(20000),
      redirect: "manual",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.token}` }
    });
    if (!response.ok) {
      const error = new Error(`Firestore request failed (HTTP ${response.status}).`);
      error.status = response.status;
      throw error;
    }
    return response.json();
  }

  async transaction(action) {
    const start = await this.request(`${this.url}:beginTransaction`, { method: "POST", body: "{}" });
    if (typeof start.transaction !== "string") throw new Error("Invalid Firestore transaction.");
    const tx = {
      get: async (path, fields) => {
        const name = `${this.root}/${path}`;
        const results = await this.request(`${this.url}:batchGet`, {
          method: "POST",
          body: JSON.stringify({ documents: [name], mask: { fieldPaths: fields }, transaction: start.transaction })
        });
        if (!Array.isArray(results) || results.length !== 1) throw new Error("Invalid Firestore response.");
        if (results[0].missing === name) return null;
        if (results[0].found?.name !== name) throw new Error("Invalid Firestore response.");
        return decodeFields(results[0].found.fields || {});
      },
      query: async structuredQuery => this.request(`${this.url}:runQuery`, {
        method: "POST",
        body: JSON.stringify({ structuredQuery, transaction: start.transaction })
      }),
      create: (path, data) => ({
        update: { name: `${this.root}/${path}`, fields: encodeFields(data) },
        currentDocument: { exists: false }
      }),
      update: (path, data) => ({
        update: { name: `${this.root}/${path}`, fields: encodeFields(data) },
        updateMask: { fieldPaths: Object.keys(data) },
        currentDocument: { exists: true }
      })
    };
    const rollback = async () => {
      try {
        await this.request(`${this.url}:rollback`, {
          method: "POST", body: JSON.stringify({ transaction: start.transaction })
        });
      } catch {
        console.error(JSON.stringify({ event: "firestore_transaction_rollback_failed" }));
      }
    };
    try {
      const outcome = await action(tx);
      await this.request(`${this.url}:commit`, {
        method: "POST", body: JSON.stringify({ transaction: start.transaction, writes: outcome.writes })
      });
      return outcome.result;
    } catch (error) {
      await rollback();
      throw error;
    }
  }

  async query(structuredQuery) {
    return this.request(`${this.url}:runQuery`, {
      method: "POST",
      body: JSON.stringify({ structuredQuery })
    });
  }
}
