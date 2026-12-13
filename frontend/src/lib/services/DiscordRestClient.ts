import { GuildEmojiResource, GuildResources, ManageableGuildSummary } from '../types/domain';

interface DiscordTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

interface DiscordUserApi {
  id: string;
  username: string;
  global_name?: string;
  email?: string;
  avatar?: string;
  locale?: string;
}

interface DiscordGuildApi {
  id: string;
  name: string;
  icon?: string;
  owner: boolean;
  permissions: string;
}

interface DiscordChannelApi {
  id: string;
  name: string;
  type: number;
  parent_id?: string | null;
}

interface DiscordRoleApi {
  id: string;
  name: string;
  color: number;
  position?: number;
  icon?: string | null;
  unicode_emoji?: string | null;
}

interface DiscordEmojiApi {
  id: string;
  name: string;
  animated?: boolean;
}

interface DiscordMemberApi {
  nick?: string | null;
  roles?: string[];
  user?: DiscordUserApi;
}

export class DiscordRestClient {
  private readonly baseUrl = 'https://discord.com/api/v10';
  private readonly botToken: string;
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly redirectUri: string;
  private static appEmojiCache: { items: GuildEmojiResource[]; expiresAt: number } | null = null;

  constructor() {
    this.botToken = process.env.DISCORD_BOT_TOKEN || '';
    this.clientId = process.env.DISCORD_CLIENT_ID || '1581415660741992571';
    this.clientSecret = process.env.DISCORD_CLIENT_SECRET || '';
    this.redirectUri =
      process.env.DISCORD_REDIRECT_URI || 'http://localhost:3000/api/auth/callback';
  }

  isOAuthConfigured(): boolean {
    return Boolean(
      this.clientId &&
        this.clientSecret &&
        this.clientSecret !== 'YOUR_DISCORD_CLIENT_SECRET'
    );
  }

  getBotInviteUrl(): string {
    return `https://discord.com/oauth2/authorize?client_id=${this.clientId}&permissions=8&scope=bot%20applications.commands`;
  }

  getAuthorizeUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      response_type: 'code',
      scope: 'identify email guilds',
      state,
      prompt: 'consent',
    });
    return `https://discord.com/oauth2/authorize?${params.toString()}`;
  }

  async exchangeCode(code: string): Promise<DiscordTokenResponse> {
    const body = new URLSearchParams({
      client_id: this.clientId,
      client_secret: this.clientSecret,
      grant_type: 'authorization_code',
      code,
      redirect_uri: this.redirectUri,
    });

    const res = await fetch(`${this.baseUrl}/oauth2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    if (!res.ok) {
      throw new Error(`Discord token exchange failed (${res.status})`);
    }
    return (await res.json()) as DiscordTokenResponse;
  }

  async getCurrentUser(accessToken: string): Promise<{
    discordId: string;
    username: string;
    globalName?: string;
    email?: string;
    avatarUrl?: string;
    locale?: string;
  }> {
    const res = await fetch(`${this.baseUrl}/users/@me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      throw new Error(`Discord user fetch failed (${res.status})`);
    }
    const data = (await res.json()) as DiscordUserApi;
    const avatarUrl = data.avatar
      ? `https://cdn.discordapp.com/avatars/${data.id}/${data.avatar}.png?size=256`
      : `https://cdn.discordapp.com/embed/avatars/0.png`;
    return {
      discordId: data.id,
      username: data.username,
      globalName: data.global_name || data.username,
      email: data.email,
      avatarUrl,
      locale: data.locale,
    };
  }

  async getBotGuildIds(): Promise<Set<string>> {
    if (!this.botToken) {
      return new Set();
    }
    const res = await fetch(`${this.baseUrl}/users/@me/guilds`, {
      headers: { Authorization: `Bot ${this.botToken}` },
    });
    if (!res.ok) {
      return new Set();
    }
    const list = (await res.json()) as DiscordGuildApi[];
    return new Set(list.map((g) => g.id));
  }

  async getManageableGuilds(accessToken: string): Promise<ManageableGuildSummary[]> {
    const [userRes, botGuildIds] = await Promise.all([
      fetch(`${this.baseUrl}/users/@me/guilds`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      }),
      this.getBotGuildIds(),
    ]);

    if (!userRes.ok) {
      return [];
    }

    const list = (await userRes.json()) as DiscordGuildApi[];
    const manageGuildBit = BigInt(0x20);
    const adminBit = BigInt(0x8);

    return list
      .filter((g) => {
        if (g.owner) {
          return true;
        }
        const perms = BigInt(g.permissions || '0');
        return (perms & adminBit) === adminBit || (perms & manageGuildBit) === manageGuildBit;
      })
      .map((g) => ({
        guildId: g.id,
        name: g.name,
        iconUrl: g.icon
          ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png?size=128`
          : undefined,
        botPresent: botGuildIds.has(g.id),
        owner: g.owner,
        planSlug: 'free' as const,
      }));
  }

  private toHexColor(colorInt: number, fallbackSeed?: string): string {
    if (colorInt > 0) {
      return `#${colorInt.toString(16).padStart(6, '0')}`;
    }
    if (!fallbackSeed) {
      return '#71717a';
    }
    const palette = ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'];
    const idx = fallbackSeed.charCodeAt(0) % palette.length;
    return palette[idx];
  }

  async getGuildResources(guildId: string): Promise<GuildResources> {
    if (!this.botToken) {
      return { channels: [], categories: [], roles: [], members: [], emojis: [] };
    }

    const headers = { Authorization: `Bot ${this.botToken}` };
    const [chRes, roleRes, memRes, emojiRes] = await Promise.all([
      fetch(`${this.baseUrl}/guilds/${guildId}/channels`, { headers }),
      fetch(`${this.baseUrl}/guilds/${guildId}/roles`, { headers }),
      fetch(`${this.baseUrl}/guilds/${guildId}/members?limit=100`, { headers }),
      fetch(`${this.baseUrl}/guilds/${guildId}/emojis`, { headers }),
    ]);

    const rawChannels = chRes.ok ? ((await chRes.json()) as DiscordChannelApi[]) : [];
    const rawRoles = roleRes.ok ? ((await roleRes.json()) as DiscordRoleApi[]) : [];
    const rawMembers = memRes.ok ? ((await memRes.json()) as DiscordMemberApi[]) : [];
    const rawEmojis = emojiRes.ok ? ((await emojiRes.json()) as DiscordEmojiApi[]) : [];

    const categories = rawChannels
      .filter((c) => c.type === 4)
      .map((c) => ({ id: c.id, name: c.name }));

    const channels = rawChannels
      .filter((c) => c.type === 0 || c.type === 5)
      .map((c) => ({
        id: c.id,
        name: c.name,
        type: c.type,
        parentId: c.parent_id || undefined,
      }));

    const sortedRoles = rawRoles
      .filter((r) => r.name !== '@everyone')
      .sort((a, b) => (b.position || 0) - (a.position || 0));

    const roleMap = new Map(sortedRoles.map((r) => [r.id, r]));

    const roles = sortedRoles.map((r) => ({
      id: r.id,
      name: r.name,
      color: r.color,
      colorHex: this.toHexColor(r.color),
      iconUrl: r.icon
        ? `https://cdn.discordapp.com/role-icons/${r.id}/${r.icon}.png?size=64`
        : undefined,
      unicodeEmoji: r.unicode_emoji || undefined,
    }));

    const members = rawMembers
      .filter((m) => Boolean(m.user))
      .map((m) => {
        const user = m.user!;
        const coloredRole = (m.roles || [])
          .map((id) => roleMap.get(id))
          .filter((r): r is DiscordRoleApi => Boolean(r && r.color > 0))
          .sort((a, b) => (b.position || 0) - (a.position || 0))[0];

        return {
          id: user.id,
          username: user.username,
          displayName: m.nick || user.global_name || user.username,
          avatarUrl: user.avatar
            ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=64`
            : undefined,
          colorHex: this.toHexColor(coloredRole?.color || 0, user.id),
        };
      });

    const emojis = rawEmojis.map((e) => ({
      id: e.id,
      name: e.name,
      animated: Boolean(e.animated),
      url: `https://cdn.discordapp.com/emojis/${e.id}.${e.animated ? 'gif' : 'png'}?size=48`,
    }));

    return { channels, categories, roles, members, emojis };
  }

  private buildMessageRequest(
    payload: Record<string, unknown>,
    files?: Array<{ name: string; buffer: Buffer; mime: string }>
  ): { headers: Record<string, string>; body: BodyInit } {
    if (!files || files.length === 0) {
      return {
        headers: {
          Authorization: `Bot ${this.botToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      };
    }

    const form = new FormData();
    const enrichedPayload = {
      ...payload,
      attachments: files.map((f, idx) => ({ id: idx, filename: f.name })),
    };
    form.append('payload_json', JSON.stringify(enrichedPayload));
    files.forEach((f, idx) => {
      form.append(`files[${idx}]`, new Blob([new Uint8Array(f.buffer)], { type: f.mime }), f.name);
    });
    return {
      headers: {
        Authorization: `Bot ${this.botToken}`,
      },
      body: form,
    };
  }

  async sendMessage(
    channelId: string,
    payload: Record<string, unknown>,
    files?: Array<{ name: string; buffer: Buffer; mime: string }>
  ): Promise<{ id: string }> {
    const req = this.buildMessageRequest(payload, files);
    const res = await fetch(`${this.baseUrl}/channels/${channelId}/messages`, {
      method: 'POST',
      headers: req.headers,
      body: req.body,
    });

    if (!res.ok) {
      const detail = await res.text();
      throw new Error(`Discord message send failed (${res.status}): ${detail}`);
    }
    return (await res.json()) as { id: string };
  }

  async editMessage(
    channelId: string,
    messageId: string,
    payload: Record<string, unknown>,
    files?: Array<{ name: string; buffer: Buffer; mime: string }>
  ): Promise<{ id: string }> {
    const req = this.buildMessageRequest(payload, files);
    const res = await fetch(`${this.baseUrl}/channels/${channelId}/messages/${messageId}`, {
      method: 'PATCH',
      headers: req.headers,
      body: req.body,
    });

    if (!res.ok) {
      const detail = await res.text();
      throw new Error(`Discord message edit failed (${res.status}): ${detail}`);
    }
    return (await res.json()) as { id: string };
  }

  async checkChannelAlive(channelId: string): Promise<boolean> {
    if (!this.botToken || !channelId) {
      return true;
    }
    try {
      const res = await fetch(`${this.baseUrl}/channels/${channelId}`, {
        headers: { Authorization: `Bot ${this.botToken}` },
      });
      if (res.status === 404) {
        return false;
      }
      if (!res.ok) {
        return true;
      }
      const data = (await res.json()) as { thread_metadata?: { archived?: boolean } };
      if (data.thread_metadata?.archived) {
        return false;
      }
      return true;
    } catch {
      return true;
    }
  }

  async getBotGuildMetaMap(): Promise<Map<string, { name: string; iconUrl?: string }>> {
    const map = new Map<string, { name: string; iconUrl?: string }>();
    if (!this.botToken) return map;
    try {
      const res = await fetch(`${this.baseUrl}/users/@me/guilds?limit=200`, {
        headers: { Authorization: `Bot ${this.botToken}` },
      });
      if (!res.ok) return map;
      const items = (await res.json()) as Array<{ id: string; name: string; icon?: string }>;
      for (const g of items) {
        map.set(g.id, {
          name: g.name,
          iconUrl: g.icon
            ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png?size=128`
            : undefined,
        });
      }
      return map;
    } catch {
      return map;
    }
  }

  async getApplicationEmojis(): Promise<GuildEmojiResource[]> {
    const cached = DiscordRestClient.appEmojiCache;
    if (cached && cached.expiresAt > Date.now()) {
      return cached.items;
    }
    if (!this.botToken || !this.clientId) return [];
    try {
      const res = await fetch(`${this.baseUrl}/applications/${this.clientId}/emojis`, {
        headers: { Authorization: `Bot ${this.botToken}` },
      });
      if (!res.ok) return [];
      const data = (await res.json()) as { items?: DiscordEmojiApi[] };
      const items = (data.items || []).map((e) => ({
        id: e.id,
        name: e.name,
        animated: Boolean(e.animated),
        url: `https://cdn.discordapp.com/emojis/${e.id}.${e.animated ? 'gif' : 'png'}?size=48`,
      }));
      DiscordRestClient.appEmojiCache = {
        items,
        expiresAt: Date.now() + 30 * 1000,
      };
      return items;
    } catch {
      return [];
    }
  }

  async getBotUserMeta(
    discordId: string
  ): Promise<{ username: string; globalName?: string; avatarUrl: string } | null> {
    if (!this.botToken || !discordId) return null;
    try {
      const res = await fetch(`${this.baseUrl}/users/${discordId}`, {
        headers: { Authorization: `Bot ${this.botToken}` },
      });
      if (!res.ok) return null;
      const data = (await res.json()) as DiscordUserApi;
      const avatarUrl = data.avatar
        ? `https://cdn.discordapp.com/avatars/${data.id}/${data.avatar}.png?size=128`
        : `https://cdn.discordapp.com/embed/avatars/0.png`;
      return {
        username: data.username,
        globalName: data.global_name || data.username,
        avatarUrl,
      };
    } catch {
      return null;
    }
  }
}
