import { GuildModel } from '../database/index.js';
import type { GuildDocument } from '../types/domain.js';

export class GuildService {
  constructor(private readonly defaultPrefix: string) {}

  async get(guildId: string): Promise<GuildDocument | null> {
    return GuildModel.findOne({ guildId }).lean();
  }

  async ensure(guildId: string, ownerId: string, name: string): Promise<GuildDocument> {
    const existing = await this.get(guildId);
    if (existing) {
      return existing;
    }

    const created = await GuildModel.create({
      guildId,
      ownerId,
      name,
      prefix: this.defaultPrefix,
      commandMode: 'both',
      defaultLocale: 'en',
      autoLocale: true,
      defaultDeliveryMode: 'thread',
      planSlug: 'free',
      staffRoleIds: [],
      staffUserIds: [],
      autoAddRoleIds: [],
      autoAddUserIds: [],
      excludeAutoAddUserIds: [],
    });

    return created.toObject();
  }

  async update(guildId: string, patch: Partial<GuildDocument>): Promise<GuildDocument | null> {
    return GuildModel.findOneAndUpdate(
      { guildId },
      { $set: { ...patch, updatedAt: new Date() } },
      { new: true }
    ).lean();
  }
}
