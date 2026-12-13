import type { ClientEvents } from 'discord.js';
import type { LeonClient } from '../handlers/client.js';

export interface Event {
  name: keyof ClientEvents;
  once: boolean;
  run: (client: LeonClient, ...args: unknown[]) => Promise<void> | void;
}

export interface EventDefinition<K extends keyof ClientEvents> {
  name: K;
  once?: boolean;
  run: (client: LeonClient, ...args: ClientEvents[K]) => Promise<void> | void;
}

export function createEvent<K extends keyof ClientEvents>(def: EventDefinition<K>): Event {
  return {
    name: def.name,
    once: def.once ?? false,
    run: def.run as Event['run'],
  };
}
