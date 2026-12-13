import {
  AdminDocument,
  AuditEventDocument,
  BootstrapPayload,
  GiftCodeDocument,
  GuildDocument,
  GuildResources,
  PlanDocument,
  PlanLimits,
  TicketDocument,
  TicketPanelDocument,
  UserDocument,
} from '../types/domain';

export class CooldownError extends Error {
  constructor(public readonly retryAfterSeconds: number) {
    super(`cooldown:${retryAfterSeconds}`);
  }
}

export class ApiClient {
  private async request<T>(url: string, init?: RequestInit): Promise<T> {
    const res = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
    });

    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      retryAfterSeconds?: number;
    };
    if (!res.ok) {
      if (res.status === 429 && data.error === 'cooldown') {
        throw new CooldownError(data.retryAfterSeconds || 60);
      }
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data as T;
  }

  getBootstrap(): Promise<BootstrapPayload> {
    return this.request<BootstrapPayload>('/api/bootstrap');
  }

  logout(): Promise<{ ok: boolean }> {
    return this.request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  }

  getGuildSettings(guildId: string): Promise<GuildDocument> {
    return this.request<GuildDocument>(`/api/guilds/${guildId}/settings`);
  }

  getGuildLimits(guildId: string): Promise<{ limits: PlanLimits; retryAfterSeconds: number }> {
    return this.request(`/api/guilds/${guildId}/limits`);
  }

  updateGuildSettings(guildId: string, patch: Partial<GuildDocument>): Promise<GuildDocument> {
    return this.request<GuildDocument>(`/api/guilds/${guildId}/settings`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  }

  saveGuildBatch(
    guildId: string,
    payload: {
      settings?: Partial<GuildDocument>;
      panels?: TicketPanelDocument[];
      deletedPanelIds?: string[];
    }
  ): Promise<{ settings: GuildDocument; panels: TicketPanelDocument[]; cooldownSeconds: number }> {
    return this.request(`/api/guilds/${guildId}/save`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  getGuildResources(guildId: string): Promise<GuildResources> {
    return this.request<GuildResources>(`/api/guilds/${guildId}/resources`);
  }

  getGuildEvents(guildId: string): Promise<AuditEventDocument[]> {
    return this.request<AuditEventDocument[]>(`/api/guilds/${guildId}/events`);
  }

  getPanels(guildId: string): Promise<TicketPanelDocument[]> {
    return this.request<TicketPanelDocument[]>(`/api/panels?guildId=${encodeURIComponent(guildId)}`);
  }

  createPanel(panel: Partial<TicketPanelDocument>): Promise<TicketPanelDocument> {
    return this.request<TicketPanelDocument>('/api/panels', {
      method: 'POST',
      body: JSON.stringify(panel),
    });
  }

  updatePanel(panelId: string, patch: Partial<TicketPanelDocument>): Promise<TicketPanelDocument> {
    return this.request<TicketPanelDocument>(`/api/panels/${panelId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  }

  deletePanel(panelId: string): Promise<{ ok: boolean }> {
    return this.request<{ ok: boolean }>(`/api/panels/${panelId}`, { method: 'DELETE' });
  }

  deployPanel(panelId: string, channelId?: string): Promise<{ ok: boolean; messageId: string }> {
    return this.request<{ ok: boolean; messageId: string }>(`/api/panels/${panelId}/deploy`, {
      method: 'POST',
      body: JSON.stringify({ channelId }),
    });
  }

  getTickets(guildId: string): Promise<TicketDocument[]> {
    return this.request<TicketDocument[]>(`/api/tickets?guildId=${encodeURIComponent(guildId)}`);
  }

  redeemCode(
    code: string,
    guildId: string
  ): Promise<{
    ok: boolean;
    code: string;
    planSlug: 'plus' | 'ultra';
    durationDays: number;
    guildId: string;
    guildName: string;
  }> {
    return this.request('/api/codes/redeem', {
      method: 'POST',
      body: JSON.stringify({ code, guildId }),
    });
  }

  getCoreSession(): Promise<{
    authenticated: boolean;
    loggedIn?: boolean;
    discordId?: string;
    username?: string;
    role?: string;
    isRoot?: boolean;
  }> {
    return this.request('/api/core/session');
  }

  getCoreOverview(): Promise<{
    isRoot: boolean;
    admins: AdminDocument[];
    users: UserDocument[];
    plans: PlanDocument[];
    guilds: GuildDocument[];
    panels: TicketPanelDocument[];
    tickets: TicketDocument[];
    giftCodes: GiftCodeDocument[];
  }> {
    return this.request('/api/core/overview');
  }

  coreAddAdmin(discordId: string, username?: string): Promise<AdminDocument> {
    return this.request<AdminDocument>('/api/core/admins', {
      method: 'POST',
      body: JSON.stringify({ discordId, username }),
    });
  }

  coreRemoveAdmin(discordId: string): Promise<{ ok: boolean }> {
    return this.request<{ ok: boolean }>(
      `/api/core/admins?discordId=${encodeURIComponent(discordId)}`,
      { method: 'DELETE' }
    );
  }

  coreCreateCodes(payload: {
    planSlug: 'plus' | 'ultra';
    durationDays: number;
    maxUses: number;
    quantity?: number;
    customCode?: string;
  }): Promise<GiftCodeDocument[]> {
    return this.request<GiftCodeDocument[]>('/api/core/codes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  coreDeleteCode(code: string): Promise<{ ok: boolean }> {
    return this.request<{ ok: boolean }>(`/api/core/codes/${encodeURIComponent(code)}`, {
      method: 'DELETE',
    });
  }

  coreUpdateUser(userId: string, patch: Partial<UserDocument>): Promise<UserDocument> {
    return this.request<UserDocument>(`/api/core/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  }

  coreDeleteUser(userId: string): Promise<{ ok: boolean }> {
    return this.request<{ ok: boolean }>(`/api/core/users/${userId}`, { method: 'DELETE' });
  }

  coreUpdateGuild(guildId: string, patch: Partial<GuildDocument>): Promise<GuildDocument> {
    return this.request<GuildDocument>(`/api/core/guilds/${guildId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  }

  coreUpdatePlan(slug: string, patch: Partial<PlanDocument>): Promise<PlanDocument> {
    return this.request<PlanDocument>(`/api/core/plans/${slug}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  }
}
