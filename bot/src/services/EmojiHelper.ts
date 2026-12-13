export interface ParsedEmoji {
  id?: string;
  name: string;
  animated?: boolean;
}

interface VerifiedCacheEntry {
  result: ParsedEmoji | null;
  expiresAt: number;
}

export class EmojiHelper {
  private readonly cache = new Map<string, VerifiedCacheEntry>();

  parse(raw?: string): ParsedEmoji | null {
    if (!raw) {
      return null;
    }
    const trimmed = raw.trim();
    if (!trimmed) {
      return null;
    }
    if (/^\d{16,22}$/.test(trimmed)) {
      return {
        id: trimmed,
        name: 'emoji',
        animated: false,
      };
    }
    const customMatch = trimmed.match(/^<(a?):([a-zA-Z0-9_~]+):(\d+)>$/);
    if (customMatch) {
      return {
        animated: customMatch[1] === 'a',
        name: customMatch[2],
        id: customMatch[3],
      };
    }
    return { name: trimmed };
  }

  async resolveVerified(raw?: string): Promise<ParsedEmoji | null> {
    const parsed = this.parse(raw);
    if (!parsed) return null;
    if (!parsed.id) return parsed;

    const cached = this.cache.get(parsed.id);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.result ? { ...cached.result, name: parsed.name || cached.result.name } : null;
    }

    const ttlMs = 10 * 60 * 1000;
    try {
      const gifRes = await fetch(`https://cdn.discordapp.com/emojis/${parsed.id}.gif?size=48`, {
        method: 'HEAD',
      });
      if (gifRes.ok) {
        const res: ParsedEmoji = { id: parsed.id, name: parsed.name || 'emoji', animated: true };
        this.cache.set(parsed.id, { result: res, expiresAt: Date.now() + ttlMs });
        return res;
      }

      const pngRes = await fetch(`https://cdn.discordapp.com/emojis/${parsed.id}.png?size=48`, {
        method: 'HEAD',
      });
      if (pngRes.ok) {
        const res: ParsedEmoji = { id: parsed.id, name: parsed.name || 'emoji', animated: false };
        this.cache.set(parsed.id, { result: res, expiresAt: Date.now() + ttlMs });
        return res;
      }

      this.cache.set(parsed.id, { result: null, expiresAt: Date.now() + ttlMs });
      return null;
    } catch {
      return parsed;
    }
  }
}