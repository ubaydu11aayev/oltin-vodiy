import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

export type Box = { seal(text: string, aad: string): string; open(sealed: string, aad: string): string };

/** Maxfiy maydonlar: AES-256-GCM. `aad` yozuvni oʻz joyiga bogʻlaydi: shifr boshqa qatorga koʻchirilsa ochilmaydi. */
export function createBox(keyBase64: string | undefined): Box {
  const key = Buffer.from(keyBase64 ?? '', 'base64');
  if (key.length !== 32) throw new Error('DATA_KEY 32 baytli base64 boʻlishi kerak.');
  return {
    seal(text, aad) {
      const iv = randomBytes(12);
      const c = createCipheriv('aes-256-gcm', key, iv).setAAD(Buffer.from(aad));
      const body = Buffer.concat([c.update(text, 'utf8'), c.final()]);
      return ['v1', iv, c.getAuthTag(), body].map((p) => (typeof p === 'string' ? p : p.toString('base64url'))).join('.');
    },
    open(sealed, aad) {
      const [version, iv, tag, body] = sealed.split('.');
      if (version !== 'v1' || !iv || !tag || body === undefined) throw new Error('Shifr koʻrinishi notoʻgʻri.');
      const d = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64url'), { authTagLength: 16 });
      d.setAAD(Buffer.from(aad)).setAuthTag(Buffer.from(tag, 'base64url'));
      return Buffer.concat([d.update(Buffer.from(body, 'base64url')), d.final()]).toString('utf8');
    },
  };
}
