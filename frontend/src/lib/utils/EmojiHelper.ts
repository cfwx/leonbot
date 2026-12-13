export interface ParsedEmoji {
  id?: string;
  name: string;
  animated?: boolean;
}

export class EmojiHelper {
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

  toCdnUrl(raw?: string): string | null {
    const parsed = this.parse(raw);
    if (!parsed?.id) {
      return null;
    }
    return `https://cdn.discordapp.com/emojis/${parsed.id}.${parsed.animated ? 'gif' : 'png'}?size=48`;
  }

  formatCustom(id: string, name: string, animated: boolean): string {
    return `<${animated ? 'a' : ''}:${name}:${id}>`;
  }
}