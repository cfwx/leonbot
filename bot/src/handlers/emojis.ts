import { readdir, readFile } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';
import type { LeonClient } from './client.js';

const FOLDER = join(__dirname, '..', '..', 'emojis');
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class EmojiSync {
  private loadingPromise?: Promise<void>;

  load(client: LeonClient): Promise<void> {
    this.loadingPromise ??= this.upload(client).finally(() => {
      this.loadingPromise = undefined;
    });
    return this.loadingPromise;
  }

  private async upload(client: LeonClient): Promise<void> {
    if (!client.application) {
      throw new Error('Bot application is not ready');
    }

    const files = (await readdir(FOLDER).catch(() => [])).filter((file) =>
      /\.(png|jpe?g|gif|webp)$/i.test(file)
    );

    const desiredNames = new Set(
      files.map((file) => basename(file, extname(file)).replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase())
    );

    const fetched = await client.application.emojis.fetch();
    const existing = new Set<string>();

    for (const emoji of fetched.values()) {
      const normalized = emoji.name?.toLowerCase();
      if (!normalized || !desiredNames.has(normalized)) {
        await emoji.delete().catch(() => null);
        await pause(250);
        continue;
      }
      existing.add(normalized);
    }

    for (const file of files) {
      const rawName = basename(file, extname(file));
      const name = rawName.replace(/[^a-zA-Z0-9_]/g, '_');
      if (existing.has(name.toLowerCase())) {
        continue;
      }

      const type = extname(file).slice(1).toLowerCase().replace('jpg', 'jpeg');
      const data = await readFile(join(FOLDER, file));

      try {
        await client.application.emojis.create({
          name,
          attachment: `data:image/${type};base64,${data.toString('base64')}`,
        });
        existing.add(name.toLowerCase());
        await pause(250);
      } catch (err) {
        console.error(`[EMOJI] failed to upload ${name}:`, (err as Error).message);
      }
    }
  }

  async fetchAll(client: LeonClient) {
    if (!client.application) {
      return client.appEmojis;
    }
    const emojis = await client.application.emojis.fetch();
    client.appEmojis.clear();
    for (const emoji of emojis.values()) {
      if (emoji.name) {
        client.appEmojis.set(emoji.name, emoji);
        if (emoji.name.includes('_')) {
          client.appEmojis.set(emoji.name.replace(/_/g, '-'), emoji);
        }
      }
    }
    return client.appEmojis;
  }
}
