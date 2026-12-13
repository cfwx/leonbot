import { Events } from 'discord.js';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { SlashCommand } from '../base/slashcommand.js';
import type { PrefixCommand } from '../base/prefixcommand.js';
import type { Event } from '../base/event.js';
import type { LeonClient } from './client.js';

const ROOT = join(__dirname, '..');

export class Loader {
  constructor(private readonly client: LeonClient) {}

  async load(): Promise<this> {
    await this.loadSlashCommands();
    await this.loadPrefixCommands();
    await this.loadEvents();
    return this;
  }

  private async loadSlashCommands(): Promise<void> {
    await this.each<SlashCommand>('commands/slash', (command) => {
      if (!command.data || !command.run) return false;
      this.client.slashCommands.set(command.data.name, command);
      return;
    });

    this.client.once(Events.ClientReady, async (readyClient) => {
      const data = this.client.slashCommands.map((c) => c.data);
      for (const guild of readyClient.guilds.cache.values()) {
        await guild.commands.set(data).catch(() => null);
      }
      if (readyClient.application) {
        await readyClient.application.commands.set(data).catch(() => null);
      }
    });

    this.client.on(Events.GuildCreate, async (guild) => {
      await guild.commands.set(this.client.slashCommands.map((c) => c.data)).catch(() => null);
    });
  }

  private async loadPrefixCommands(): Promise<void> {
    await this.each<PrefixCommand>('commands/prefix', (command) => {
      if (!command.name || !command.run) return false;
      this.client.prefixCommands.set(command.name, command);
      for (const alias of command.aliases) {
        this.client.prefixCommands.set(alias, command);
      }
      return;
    });
  }

  private async loadEvents(): Promise<void> {
    await this.each<Event>('events', (event) => {
      if (!event.name || !event.run) return false;
      const listener = (...args: unknown[]) => event.run(this.client, ...args);
      if (event.once) {
        this.client.once(event.name, listener);
      } else {
        this.client.on(event.name, listener);
      }
      return;
    });
  }

  private async each<T>(folder: string, handler: (item: T) => void | false): Promise<void> {
    for (const file of await this.findFiles(join(ROOT, folder))) {
      const mod = await import(pathToFileURL(file).href);
      const item: T | undefined =
        mod?.default && (mod.default as { default?: T }).default
          ? (mod.default as { default?: T }).default
          : (mod?.default ?? mod);

      if (!item || handler(item) === false) {
        console.warn(`[${folder}] ${file} ignored: invalid format`);
      }
    }
  }

  private async findFiles(root: string): Promise<string[]> {
    const files: string[] = [];
    let level = [root];

    while (level.length) {
      const next: string[] = [];
      for (const dir of level) {
        const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
        for (const entry of entries) {
          const path = join(dir, entry.name);
          if (entry.isDirectory()) {
            next.push(path);
          } else if (/(?<!\.d)\.(ts|js)$/.test(entry.name)) {
            files.push(path);
          }
        }
      }
      level = next;
    }

    return files;
  }
}
