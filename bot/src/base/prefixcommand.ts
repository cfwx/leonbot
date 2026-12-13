import type { Message } from 'discord.js';
import type { LeonClient } from '../handlers/client.js';

export interface PrefixCommand {
  name: string;
  description?: string;
  aliases: string[];
  run: (client: LeonClient, message: Message, args: string[], cmdName?: string) => Promise<void> | void;
}

export interface PrefixCommandDefinition {
  name: string;
  description?: string;
  aliases?: string[];
  run: (client: LeonClient, message: Message, args: string[], cmdName?: string) => Promise<void> | void;
}

export function createPrefixCommand(def: PrefixCommandDefinition): PrefixCommand {
  return {
    name: def.name,
    description: def.description,
    aliases: def.aliases ?? [],
    run: def.run,
  };
}
