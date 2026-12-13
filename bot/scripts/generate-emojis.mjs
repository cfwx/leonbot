import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const sharp = require(resolve('f:/leonbot/frontend/node_modules/sharp'));

const ICONS_DIR = resolve('f:/leonbot/frontend/node_modules/lucide-react/dist/esm/icons');
const OUTPUT_DIR = resolve('f:/leonbot/bot/emojis');

const ICON_SPECS = [
  { name: 'ticket', lucide: 'ticket', colors: ['#6366F1', '#38BDF8'] },
  { name: 'claim', lucide: 'shield-check', colors: ['#10B981', '#34D399'] },
  { name: 'close', lucide: 'lock', colors: ['#EF4444', '#FB7185'] },
  { name: 'reopen', lucide: 'lock-open', colors: ['#22C55E', '#4ADE80'] },
  { name: 'delete', lucide: 'trash-2', colors: ['#F43F5E', '#FF6B8B'] },
  { name: 'staff', lucide: 'wrench', colors: ['#8B5CF6', '#C084FC'] },
  { name: 'add_member', lucide: 'user-plus', colors: ['#06B6D4', '#34D399'] },
  { name: 'remove_member', lucide: 'user-minus', colors: ['#F97316', '#EF4444'] },
  { name: 'notify', lucide: 'bell-ring', colors: ['#F59E0B', '#FDE047'] },
  { name: 'rename', lucide: 'pencil', colors: ['#3B82F6', '#60A5FA'] },
  { name: 'unclaim', lucide: 'rotate-ccw', colors: ['#EAB308', '#FB923C'] },
  { name: 'download_html', lucide: 'download', colors: ['#14B8A6', '#2DD4BF'] },
  { name: 'go_to_ticket', lucide: 'external-link', colors: ['#6366F1', '#818CF8'] },
  { name: 'transcript', lucide: 'file-text', colors: ['#0EA5E9', '#38BDF8'] },
  { name: 'check', lucide: 'circle-check', colors: ['#10B981', '#4ADE80'] },
  { name: 'cancel', lucide: 'circle-x', colors: ['#EF4444', '#F87171'] },
  { name: 'warning', lucide: 'triangle-alert', colors: ['#F59E0B', '#FBBF24'] },
  { name: 'info', lucide: 'info', colors: ['#0EA5E9', '#60A5FA'] },
  { name: 'help', lucide: 'circle-help', colors: ['#8B5CF6', '#60A5FA'] },
  { name: 'settings', lucide: 'settings', colors: ['#64748B', '#CBD5E1'] },
  { name: 'chat', lucide: 'message-square', colors: ['#3B82F6', '#38BDF8'] },
  { name: 'mail', lucide: 'mail', colors: ['#06B6D4', '#60A5FA'] },
  { name: 'members', lucide: 'users', colors: ['#6366F1', '#38BDF8'] },
  { name: 'user', lucide: 'user', colors: ['#3B82F6', '#818CF8'] },
  { name: 'crown', lucide: 'crown', colors: ['#F59E0B', '#FDE047'] },
  { name: 'star', lucide: 'star', colors: ['#FBBF24', '#FEF08A'] },
  { name: 'sparkles', lucide: 'sparkles', colors: ['#EC4899', '#A855F7'] },
  { name: 'zap', lucide: 'zap', colors: ['#FACC15', '#FB923C'] },
  { name: 'flame', lucide: 'flame', colors: ['#F97316', '#EF4444'] },
  { name: 'heart', lucide: 'heart', colors: ['#F43F5E', '#FB7185'] },
  { name: 'gift', lucide: 'gift', colors: ['#EC4899', '#8B5CF6'] },
  { name: 'cart', lucide: 'shopping-cart', colors: ['#10B981', '#06B6D4'] },
  { name: 'credit_card', lucide: 'credit-card', colors: ['#3B82F6', '#6366F1'] },
  { name: 'coins', lucide: 'coins', colors: ['#EAB308', '#FDE047'] },
  { name: 'bag', lucide: 'shopping-bag', colors: ['#F43F5E', '#FB923C'] },
  { name: 'package', lucide: 'package', colors: ['#D97706', '#FBBF24'] },
  { name: 'gamepad', lucide: 'gamepad-2', colors: ['#8B5CF6', '#3B82F6'] },
  { name: 'headphones', lucide: 'headphones', colors: ['#06B6D4', '#3B82F6'] },
  { name: 'bug', lucide: 'bug', colors: ['#EF4444', '#F97316'] },
  { name: 'code', lucide: 'code-xml', colors: ['#06B6D4', '#818CF8'] },
  { name: 'terminal', lucide: 'terminal', colors: ['#10B981', '#2DD4BF'] },
  { name: 'globe', lucide: 'globe', colors: ['#2563EB', '#22D3EE'] },
  { name: 'link', lucide: 'link-2', colors: ['#0EA5E9', '#818CF8'] },
  { name: 'pin', lucide: 'pin', colors: ['#F43F5E', '#FB923C'] },
  { name: 'clock', lucide: 'clock', colors: ['#60A5FA', '#A78BFA'] },
  { name: 'calendar', lucide: 'calendar', colors: ['#6366F1', '#38BDF8'] },
  { name: 'folder', lucide: 'folder', colors: ['#F59E0B', '#FCD34D'] },
  { name: 'image', lucide: 'image', colors: ['#EC4899', '#38BDF8'] },
  { name: 'megaphone', lucide: 'megaphone', colors: ['#F97316', '#FACC15'] },
  { name: 'shield', lucide: 'shield', colors: ['#3B82F6', '#818CF8'] },
];

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function loadLucidePrimitives(lucideName) {
  let filePath = join(ICONS_DIR, `${lucideName}.mjs`);
  for (let hop = 0; hop < 3; hop += 1) {
    const mod = await import(pathToFileURL(filePath).href);
    if (mod?.__iconData?.node) {
      return mod.__iconData.node;
    }
    const raw = readFileSync(filePath, 'utf8');
    const reexport = raw.match(/export\s+\{\s*default\s*\}\s+from\s+['"]\.\/([^'"]+)['"]/);
    if (!reexport) {
      break;
    }
    filePath = join(ICONS_DIR, reexport[1].endsWith('.mjs') ? reexport[1] : `${reexport[1]}.mjs`);
  }
  throw new Error(`Missing __iconData.node for ${lucideName}`);
}

function buildPrimitiveMarkup(nodes) {
  return nodes
    .map(([tag, attrs]) => {
      const entries = Object.entries(attrs)
        .filter(([k]) => k !== 'key')
        .map(([k, v]) => `${k}="${escapeXml(v)}"`)
        .join(' ');
      return `<${tag} ${entries} />`;
    })
    .join('\n    ');
}

function buildSvg(nodes, variant, colors) {
  const shapes = buildPrimitiveMarkup(nodes);
  if (variant === 'white') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="-1.5 -1.5 27 27" fill="none">
  <g stroke="#FFFFFF" stroke-width="2.45" stroke-linecap="round" stroke-linejoin="round" fill="none">
    ${shapes}
  </g>
</svg>`;
  }

  if (variant === 'rainbow') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="-1.5 -1.5 27 27" fill="none">
  <defs>
    <linearGradient id="grad" gradientUnits="userSpaceOnUse" x1="2" y1="4" x2="22" y2="19">
      <stop offset="0%" stop-color="#FF1E56" />
      <stop offset="17%" stop-color="#FF7A00" />
      <stop offset="34%" stop-color="#FFE600" />
      <stop offset="50%" stop-color="#00E676" />
      <stop offset="67%" stop-color="#00C2FF" />
      <stop offset="84%" stop-color="#7C3AED" />
      <stop offset="100%" stop-color="#FF2EF5" />
    </linearGradient>
  </defs>
  <g stroke="url(#grad)" stroke-width="2.45" stroke-linecap="round" stroke-linejoin="round" fill="none">
    ${shapes}
  </g>
</svg>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="-1.5 -1.5 27 27" fill="none">
  <defs>
    <linearGradient id="grad" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22">
      <stop offset="0%" stop-color="${colors[0]}" />
      <stop offset="100%" stop-color="${colors[1]}" />
    </linearGradient>
  </defs>
  <g stroke="url(#grad)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none">
    ${shapes}
  </g>
</svg>`;
}

function readDiscordEnv() {
  const candidates = [
    resolve('f:/leonbot/frontend/.env.local'),
    resolve('f:/leonbot/bot/.env'),
  ];
  let token = '';
  let clientId = '1581415660741992571';
  for (const path of candidates) {
    if (!existsSync(path)) continue;
    const content = readFileSync(path, 'utf8');
    if (!token) {
      const m = content.match(/^DISCORD_BOT_TOKEN=(.+)$/m) || content.match(/^DISCORD_TOKEN=(.+)$/m);
      if (m) token = m[1].trim().replace(/^["']|["']$/g, '');
    }
    const c = content.match(/^DISCORD_CLIENT_ID=(.+)$/m);
    if (c) clientId = c[1].trim().replace(/^["']|["']$/g, '');
  }
  return { token, clientId };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function discordRequest(url, token, init = {}) {
  while (true) {
    const res = await fetch(url, {
      ...init,
      headers: {
        Authorization: `Bot ${token}`,
        ...(init.headers || {}),
      },
    });
    if (res.status === 429) {
      const body = await res.json().catch(() => ({}));
      const waitMs = Math.ceil(((body.retry_after || 1) + 0.25) * 1000);
      await sleep(waitMs);
      continue;
    }
    const remaining = res.headers.get('x-ratelimit-remaining');
    const resetAfter = res.headers.get('x-ratelimit-reset-after');
    if (remaining === '0' && resetAfter) {
      await sleep(Math.ceil((Number(resetAfter) + 0.2) * 1000));
    }
    return res;
  }
}

async function generateAllPngs() {
  if (!existsSync(OUTPUT_DIR)) {
    mkdirSync(OUTPUT_DIR, { recursive: true });
  }
  for (const existing of readdirSync(OUTPUT_DIR)) {
    if (/\.png$/i.test(existing)) {
      unlinkSync(join(OUTPUT_DIR, existing));
    }
  }

  let count = 0;
  for (const spec of ICON_SPECS) {
    const primitives = await loadLucidePrimitives(spec.lucide);
    const variants = [
      { key: 'normal', file: `${spec.name}.png` },
      { key: 'white', file: `${spec.name}_white.png` },
      { key: 'rainbow', file: `${spec.name}_rainbow.png` },
    ];
    for (const v of variants) {
      const svg = buildSvg(primitives, v.key, spec.colors);
      await sharp(Buffer.from(svg), { density: 384 })
        .resize(128, 128)
        .png({ compressionLevel: 9 })
        .toFile(join(OUTPUT_DIR, v.file));
      count += 1;
    }
  }
  console.log(`GENERATED_PNGS=${count}`);
}

async function syncToDiscord() {
  const { token, clientId } = readDiscordEnv();
  if (!token) {
    throw new Error('Missing DISCORD_BOT_TOKEN in env files');
  }
  const baseUrl = `https://discord.com/api/v10/applications/${clientId}/emojis`;
  const listRes = await discordRequest(baseUrl, token);
  if (!listRes.ok) {
    throw new Error(`Failed to fetch existing emojis (${listRes.status})`);
  }
  const existing = (await listRes.json()).items || [];
  let deleted = 0;
  for (const item of existing) {
    const delRes = await discordRequest(`${baseUrl}/${item.id}`, token, { method: 'DELETE' });
    if (delRes.ok || delRes.status === 204) {
      deleted += 1;
    }
    await sleep(120);
  }

  const files = readdirSync(OUTPUT_DIR)
    .filter((f) => /\.png$/i.test(f))
    .sort();
  let uploaded = 0;
  for (const file of files) {
    const name = file.replace(/\.png$/i, '');
    const buf = await readFile(join(OUTPUT_DIR, file));
    const image = `data:image/png;base64,${buf.toString('base64')}`;
    const postRes = await discordRequest(baseUrl, token, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, image }),
    });
    if (!postRes.ok) {
      const errText = await postRes.text();
      throw new Error(`Upload failed for ${name} (${postRes.status}): ${errText}`);
    }
    uploaded += 1;
    await sleep(150);
  }
  console.log(`DISCORD_DELETED=${deleted} DISCORD_UPLOADED=${uploaded}`);
}

async function main() {
  await generateAllPngs();
  if (process.argv.includes('--sync')) {
    await syncToDiscord();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
