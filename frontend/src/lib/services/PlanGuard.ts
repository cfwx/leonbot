import { Database } from '../db/Database';
import { PlanLimits, TicketPanelDocument } from '../types/domain';
import { PanelSerializer } from './PanelSerializer';

export const DEFAULT_FREE_LIMITS: PlanLimits = {
  maxPanels: 1,
  maxContainersPerMessage: 1,
  maxEmbedsPerMessage: 1,
  maxSelectOptions: 3,
  maxButtonsPerPanel: 2,
  maxOpenTicketsPerUser: 1,
  saveCooldownSeconds: 60,
  transcriptRetentionHours: 0,
  allowComponentsV2: true,
  allowCategoryMode: true,
  allowTranscripts: false,
  allowCustomPrefix: false,
  allowCustomMessages: false,
};

export class PlanGuard {
  private readonly serializer = new PanelSerializer();

  constructor(private readonly db: Database) {}

  async getGuildLimits(guildId: string): Promise<PlanLimits> {
    try {
      const [guildsCol, plansCol] = await Promise.all([this.db.guilds(), this.db.plans()]);
      const guild = await guildsCol.findOne({ guildId });
      const expired =
        guild?.planExpiresAt && new Date(guild.planExpiresAt).getTime() <= Date.now();
      const slug = expired ? 'free' : guild?.planSlug || 'free';
      const plan = await plansCol.findOne({ slug });
      const base = plan?.limits || DEFAULT_FREE_LIMITS;
      return {
        ...base,
        ...(guild?.limitOverrides || {}),
      };
    } catch {
      return DEFAULT_FREE_LIMITS;
    }
  }

  async checkSaveCooldown(
    guildId: string
  ): Promise<{ ok: boolean; retryAfterSeconds: number }> {
    const limits = await this.getGuildLimits(guildId);
    const guildsCol = await this.db.guilds();
    const guild = await guildsCol.findOne({ guildId });
    if (!guild?.lastSavedAt) {
      return { ok: true, retryAfterSeconds: 0 };
    }
    const elapsedSec = Math.floor((Date.now() - new Date(guild.lastSavedAt).getTime()) / 1000);
    const cooldown = limits.saveCooldownSeconds ?? 60;
    if (elapsedSec < cooldown) {
      return { ok: false, retryAfterSeconds: cooldown - elapsedSec };
    }
    return { ok: true, retryAfterSeconds: 0 };
  }

  async checkCanCreatePanel(guildId: string): Promise<{ ok: boolean; error?: string }> {
    const limits = await this.getGuildLimits(guildId);
    const panelsCol = await this.db.panels();
    const count = await panelsCol.countDocuments({ guildId });
    if (count >= limits.maxPanels) {
      return { ok: false, error: `Panel limit reached (${count}/${limits.maxPanels}).` };
    }
    return { ok: true };
  }

  async checkPanelUpdate(
    guildId: string,
    panel: TicketPanelDocument
  ): Promise<{ ok: boolean; error?: string }> {
    const limits = await this.getGuildLimits(guildId);

    if (panel.deliveryMode === 'category' && !limits.allowCategoryMode) {
      return { ok: false, error: 'Category mode is not enabled on this server plan.' };
    }

    const report = this.serializer.inspect(panel);
    if (!report.valid) {
      return { ok: false, error: report.errors[0] };
    }

    if (report.stats.containerCount > limits.maxContainersPerMessage) {
      return {
        ok: false,
        error: `Container limit exceeded (${report.stats.containerCount}/${limits.maxContainersPerMessage}).`,
      };
    }

    if (report.stats.embedCount > limits.maxEmbedsPerMessage) {
      return {
        ok: false,
        error: `Embed limit exceeded (${report.stats.embedCount}/${limits.maxEmbedsPerMessage}).`,
      };
    }

    if (report.stats.selectOptionCount > limits.maxSelectOptions) {
      return {
        ok: false,
        error: `Select option limit exceeded (${report.stats.selectOptionCount}/${limits.maxSelectOptions}).`,
      };
    }

    if (report.stats.buttonCount > limits.maxButtonsPerPanel) {
      return {
        ok: false,
        error: `Button limit exceeded (${report.stats.buttonCount}/${limits.maxButtonsPerPanel}).`,
      };
    }

    return { ok: true };
  }
}
