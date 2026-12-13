import {
  AuditEventDocument,
  BootstrapPayload,
  GuildDocument,
  GuildResources,
  PlanLimits,
  TicketDocument,
  TicketPanelDocument,
} from '../types/domain';
import { ApiClient } from './ApiClient';

export interface GuildWorkspaceCache {
  settings: GuildDocument;
  limits: PlanLimits;
  retryAfterSeconds: number;
  resources: GuildResources;
  panels: TicketPanelDocument[];
  tickets: TicketDocument[];
  events: AuditEventDocument[];
}

export class AppStore {
  readonly api = new ApiClient();
  private bootstrapCache: BootstrapPayload | null = null;
  private bootstrapPromise: Promise<BootstrapPayload> | null = null;
  private readonly guildCache = new Map<string, GuildWorkspaceCache>();

  async loadBootstrap(force = false): Promise<BootstrapPayload> {
    if (this.bootstrapCache && !force) {
      return this.bootstrapCache;
    }
    if (!this.bootstrapPromise || force) {
      this.bootstrapPromise = this.api.getBootstrap().then((data) => {
        this.bootstrapCache = data;
        return data;
      });
    }
    return this.bootstrapPromise;
  }

  clearBootstrap(): void {
    this.bootstrapCache = null;
    this.bootstrapPromise = null;
    this.guildCache.clear();
  }

  async loadGuildWorkspace(guildId: string, force = false): Promise<GuildWorkspaceCache> {
    const existing = this.guildCache.get(guildId);
    if (existing && !force) {
      return existing;
    }
    const [settings, limitData, resources, panels, tickets, events] = await Promise.all([
      this.api.getGuildSettings(guildId),
      this.api.getGuildLimits(guildId),
      this.api.getGuildResources(guildId),
      this.api.getPanels(guildId),
      this.api.getTickets(guildId),
      this.api.getGuildEvents(guildId),
    ]);
    const cache: GuildWorkspaceCache = {
      settings,
      limits: limitData.limits,
      retryAfterSeconds: limitData.retryAfterSeconds,
      resources,
      panels,
      tickets,
      events,
    };
    this.guildCache.set(guildId, cache);
    return cache;
  }

  invalidateGuild(guildId: string): void {
    this.guildCache.delete(guildId);
  }
}
