const STORE = 'viraam.webkey.v1';
const b64u = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

let cached: Promise<{ keyId: string; key: CryptoKey }> | null = null;

// Sandbox software key for browser clients. Phones use the Android Keystore (TEE) instead.
async function getKey() {
  const stored = localStorage.getItem(STORE);
  if (stored) {
    const { keyId, priv } = JSON.parse(stored);
    const key = await crypto.subtle.importKey('jwk', priv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    return { keyId, key };
  }
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const priv = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const pub = await crypto.subtle.exportKey('jwk', pair.publicKey);
  const keyId = `key_web_${(pub.x ?? '').slice(0, 8)}`;
  localStorage.setItem(STORE, JSON.stringify({ keyId, priv, pub }));
  return { keyId, key: pair.privateKey };
}

export async function signPayload<T extends object>(payload: T) {
  cached ??= getKey();
  const { keyId, key } = await cached;
  const nonce = b64u(crypto.getRandomValues(new Uint8Array(16)).buffer);
  const body = { ...payload, keyId, nonce, ts: Date.now() };
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(JSON.stringify(body)));
  return { ...body, signature: b64u(sig) };
}
