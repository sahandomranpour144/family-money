/** Passphrase encryption: PBKDF2-SHA256 → AES-256-GCM. Everything that leaves the phone goes through here. */
const ITERATIONS = 600_000;

interface Envelope {
  app: 'family-money';
  v: 1;
  salt: string;
  iv: string;
  data: string;
}

type Bytes = Uint8Array<ArrayBuffer>;

export function toBase64(bytes: Uint8Array): string {
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}

const fromBase64 = (text: string): Bytes => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

export interface Vault {
  encrypt(plain: string): Promise<string>;
  decrypt(sealed: string): Promise<string>;
}

export function createVault(passphrase: string): Vault {
  const keys = new Map<string, Promise<CryptoKey>>();
  let writeSalt = '';

  function keyFor(salt: string): Promise<CryptoKey> {
    let key = keys.get(salt);
    if (!key) {
      key = (async () => {
        const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase.normalize('NFC')), 'PBKDF2', false, [
          'deriveKey',
        ]);
        return crypto.subtle.deriveKey(
          { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(salt), iterations: ITERATIONS },
          base,
          { name: 'AES-GCM', length: 256 },
          false,
          ['encrypt', 'decrypt'],
        );
      })();
      keys.set(salt, key);
    }
    return key;
  }

  return {
    async encrypt(plain) {
      writeSalt ||= toBase64(crypto.getRandomValues(new Uint8Array(16)));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFor(writeSalt), new TextEncoder().encode(plain));
      const envelope: Envelope = {
        app: 'family-money',
        v: 1,
        salt: writeSalt,
        iv: toBase64(iv),
        data: toBase64(new Uint8Array(sealed)),
      };
      return JSON.stringify(envelope);
    },

    async decrypt(text) {
      let envelope: Envelope;
      try {
        envelope = JSON.parse(text);
      } catch {
        throw new Error('bad-file');
      }
      if (envelope?.app !== 'family-money' || envelope.v !== 1) throw new Error('bad-file');
      try {
        const plain = await crypto.subtle.decrypt(
          { name: 'AES-GCM', iv: fromBase64(envelope.iv) },
          await keyFor(envelope.salt),
          fromBase64(envelope.data),
        );
        // Reuse the salt we have already paid to derive a key for.
        writeSalt ||= envelope.salt;
        return new TextDecoder().decode(plain);
      } catch {
        throw new Error('wrong-passphrase');
      }
    },
  };
}
