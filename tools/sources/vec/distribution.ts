import assert from 'node:assert/strict';
import { load } from 'cheerio';
import { clean, count, displayName, lastUpdated, type Summary } from './district.ts';

interface Round {
  from: number;
  transfers: number[];
  totals: number[];
}

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

export function parseDistribution(html: string, summary: Summary, source: string) {
  const $ = load(html);
  assert.equal(clean($('h1').text()), `${summary.name} District distribution of preferences`);
  const elected = clean($('.left-column p b').text());
  assert.equal(!!elected, summary.declared, 'Declaration differs from index');
  if (elected) assert.equal(displayName(elected), summary.leaderName);
  const updated = lastUpdated($);
  const stats = new Map(
    $('p.list-item-title')
      .toArray()
      .map((title) => [
        clean($(title).text()),
        clean($(title).next('.list-item-body').text()).split(' ')[0]
      ])
  );
  const stat = (label: string) => count(stats.get(label) ?? '');
  const enrolled = stat('Total enrolled voters:');
  const formal = stat('Formal votes:');
  const informal = stat('Informal votes:');
  assert.equal(formal + informal, stat('Total votes:'), 'Total votes mismatch');
  assert(formal + informal <= enrolled, 'More votes than enrolled voters');
  const container = $('.multicolumn-results-table-container');
  const majority = count(
    clean(container.find('strong:contains("Total votes needed") + span').text())
  );
  assert.equal(majority, Math.floor(formal / 2) + 1, 'Majority mismatch');

  const table = container.find('table');
  assert.equal(table.length, 1, 'Expected one distribution table');
  const headers = table.find('thead th');
  assert.equal(clean(headers.last().text()), 'Total');
  const columns = headers.slice(1, -1).toArray();
  const rows = table
    .find('tbody tr')
    .toArray()
    .map((tr) => {
      const label = clean($(tr).children('th').text());
      const cells = $(tr)
        .children('td')
        .toArray()
        .map((td) => clean($(td).text()));
      assert.equal(cells.length, columns.length + 1, `Wrong column count: ${label}`);
      return { label, values: cells.slice(0, -1), total: count(cells.at(-1)!) };
    });
  assert(
    columns.length >= 2 && rows.length === 1 + 2 * (columns.length - 2),
    'Incomplete distribution'
  );
  const primary = rows[0];
  assert.equal(primary.label, 'First preference votes');
  assert.equal(primary.total, formal);
  const candidates = columns.map((th, i) => ({
    name: displayName($(th).children('a').text()),
    party: clean($(th).children('div').text()),
    votes: count(primary.values[i])
  }));
  let before = candidates.map((c) => c.votes);
  assert.equal(sum(before), formal, 'Primary votes mismatch');
  const excluded = new Set<number>();
  const rounds: Round[] = [];
  for (let i = 1; i < rows.length; i += 2) {
    const transfer = rows[i];
    const after = rows[i + 1];
    const label = transfer.label.match(
      /^([\d,]+) ballot papers transferred from (\d+)(?:st|nd|rd|th) excluded candidate,/
    );
    assert(label, `Unexpected transfer: ${transfer.label}`);
    assert.equal(count(label[2]), rounds.length + 1, 'Transfer order mismatch');
    assert.equal(count(label[1]), transfer.total, 'Transfer heading mismatch');
    assert.equal(after.label, i + 2 === rows.length ? 'Final Total' : 'Progressive total');
    const from = transfer.values.indexOf('Excluded');
    assert(from !== -1 && !excluded.has(from), 'Missing or repeated exclusion');
    assert.equal(transfer.total, before[from], 'Excluded pile mismatch');
    excluded.add(from);
    const totals = after.values.map((value, j) => {
      if (excluded.has(j) && !value) return 0;
      const total = count(value);
      if (excluded.has(j)) assert.equal(total, 0, 'Excluded candidate retains votes');
      return total;
    });
    const transfers = transfer.values.map((value, j) => {
      if (j === from) return 0;
      // VEC also leaves some continuing zero-transfer cells blank. Only accept
      // that interpretation if the published before/after totals prove it.
      const votes = value === '' ? 0 : count(value);
      assert.equal(
        before[j] + votes,
        totals[j],
        `Round ${rounds.length + 1}: ${candidates[j].name} delta`
      );
      return votes;
    });
    assert.equal(sum(transfers), transfer.total, 'Transfers do not conserve the pile');
    assert.equal(after.total, formal);
    assert.equal(sum(totals), formal, 'Round does not conserve formal votes');
    rounds.push({ from, transfers, totals });
    before = totals;
  }

  const leader = candidates.find((_, i) => before[i] >= majority);
  if (summary.declared) assert.equal(leader?.name, summary.leaderName, 'Elected member mismatch');
  const result: Summary = {
    ...summary,
    available: true,
    leader: leader?.party ?? '',
    leaderName: leader?.name ?? ''
  };
  return {
    summary: result,
    detail: { ...result, source, updated, formal, informal, enrolled, majority, candidates, rounds }
  };
}
