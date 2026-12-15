import assert from 'node:assert/strict';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { page, type Mode } from './cache.ts';
import { indexUrl, parseDistrict, parseIndex, type Summary } from './district.ts';
import { parseDistribution } from './distribution.ts';

const output = 'static/data/vic-2026';

function publish(path: string, data: unknown) {
  const staging = `.cache/vec/${path.replace('/', '-')}.tmp`;
  writeFileSync(staging, JSON.stringify(data, null, 2) + '\n');
  renameSync(staging, `${output}/${path}`);
}

async function run(mode: Mode) {
  const index = await page(indexUrl, mode);
  const { updated, districts } = parseIndex(index.html);
  type Result = { summary: Summary; detail?: ReturnType<typeof parseDistribution>['detail'] };
  const results: Result[] = [];
  const queue = districts.entries();
  async function worker() {
    for (const [i, district] of queue) {
      try {
        const html = (await page(district.url, mode)).html;
        const { summary, source } = parseDistrict(html, district);
        results[i] = source
          ? parseDistribution((await page(source, mode)).html, summary, source)
          : { summary };
      } catch (cause) {
        throw new Error(`Failed to import ${district.summary.name}`, { cause });
      }
    }
  }
  // Finish all parsing and arithmetic checks before replacing any public file.
  await Promise.all([worker(), worker(), worker()]);
  mkdirSync(`${output}/seats`, { recursive: true });
  const seats = results.map(({ summary }) => summary);
  let rounds = 0;
  for (const { summary, detail } of results) {
    if (detail) {
      publish(`seats/${summary.id}.json`, detail);
      rounds += detail.rounds.length;
    } else {
      console.warn(
        `${summary.name}: distribution unavailable; ${summary.leaderName ? 'leader from district page' : 'no leader published'}`
      );
    }
  }
  publish('index.json', { retrieved: index.retrieved, source: indexUrl, updated, seats });
  console.log(
    `${seats.filter((s) => s.available).length}/${seats.length} distributions, ${rounds} transfers verified, ${seats.filter((s) => s.declared).length} declared.`
  );
}

const flags = process.argv.slice(2);
assert(
  flags.length === 0 || (flags.length === 1 && ['--refresh', '--offline'].includes(flags[0])),
  'Usage: tsx tools/sources/vec/import.ts [--refresh | --offline]'
);
run(
  flags.includes('--refresh') ? 'refresh' : flags.includes('--offline') ? 'offline' : 'cached'
).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
