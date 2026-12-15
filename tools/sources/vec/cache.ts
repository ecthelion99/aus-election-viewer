import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

export type Mode = 'cached' | 'refresh' | 'offline';
const directory = '.cache/vec';
const digest = (text: string) => createHash('sha256').update(text).digest('hex');

interface Metadata {
  source: string;
  retrieved: string;
  updated: string;
  hash: string;
  etag: string | null;
  lastModified: string | null;
}

let nextStart = 0;
async function download(source: string, previous?: Metadata) {
  const headers = new Headers();
  if (previous?.etag) headers.set('If-None-Match', previous.etag);
  if (previous?.lastModified) headers.set('If-Modified-Since', previous.lastModified);

  for (let attempt = 0; ; attempt++) {
    // Space request starts across all workers, including retries.
    const start = Math.max(Date.now(), nextStart);
    nextStart = start + 350;
    await sleep(start - Date.now());
    let response: Response | undefined;
    try {
      response = await fetch(source, { headers, signal: AbortSignal.timeout(25_000) });
      if (response.status === 304 && previous)
        return { ...previous, retrieved: new Date().toISOString() };
      if (!response.ok) {
        await response.body?.cancel();
        throw new Error(`HTTP ${response.status} ${source}`);
      }
      const html = await response.text();
      const hash = digest(html);
      writeFileSync(`${directory}/${hash}.html`, html);
      return {
        source,
        hash,
        retrieved: new Date().toISOString(),
        updated: html.match(/Last updated:\s*([^<]+)/i)?.[1]?.trim() ?? '',
        etag: response.headers.get('etag'),
        lastModified: response.headers.get('last-modified')
      };
    } catch (error) {
      const status = response?.status;
      if (attempt >= 2 || (status && status >= 400 && status < 500 && status !== 429)) throw error;
      const wait = Number(response?.headers.get('retry-after')) * 1000 || 1500 * 2 ** attempt;
      nextStart = Math.max(nextStart, Date.now() + wait);
    }
  }
}

export async function page(source: string, mode: Mode) {
  assert.equal(new URL(source).origin, 'https://www.vec.vic.gov.au');
  const file = `${directory}/${digest(source)}.json`;
  let meta: Metadata | undefined = existsSync(file)
    ? JSON.parse(readFileSync(file, 'utf8'))
    : undefined;
  if (!meta || mode === 'refresh') {
    assert(mode !== 'offline', `Missing offline snapshot: ${source}`);
    mkdirSync(directory, { recursive: true });
    meta = await download(source, meta);
    writeFileSync(`${file}.tmp`, JSON.stringify(meta, null, 2));
    renameSync(`${file}.tmp`, file);
  }
  const html = readFileSync(`${directory}/${meta.hash}.html`, 'utf8');
  assert(meta.source === source && digest(html) === meta.hash, `Cache mismatch: ${source}`);
  return { html, retrieved: meta.retrieved };
}
