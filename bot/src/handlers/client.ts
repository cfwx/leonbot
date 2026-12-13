import { ApplicationEmoji, Client, Collection, type ClientOptions } from 'discord.js';
import type { PrefixCommand } from '../base/prefixcommand.js';
import type { SlashCommand } from '../base/slashcommand.js';
import { LocaleService } from '../services/LocaleService.js';
import { PlanGuard } from '../services/PlanGuard.js';
import { EventLogger } from '../services/EventLogger.js';
import { GuildService } from '../services/GuildService.js';
import { TicketService } from '../services/TicketService.js';

export class LeonClient extends Client {
  readonly slashCommands = new Collection<string, SlashCommand>();
  readonly prefixCommands = new Collection<string, PrefixCommand>();
  readonly appEmojis = new Collection<string, ApplicationEmoji>();
  readonly localeService = new LocaleService();
  readonly planGuard = new PlanGuard();
  readonly eventLogger = new EventLogger();
  readonly guildService = new GuildService(process.env.DEFAULT_PREFIX || '!');
  readonly ticketService: TicketService;

  constructor(options: ClientOptions) {
    super(options);
    this.setMaxListeners(0);
    this.ticketService = new TicketService(
      this.guildService,
      this.planGuard,
      this.localeService,
      this.eventLogger,
      this.appEmojis
    );
  }
}
