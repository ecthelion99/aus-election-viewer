import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { displayName, indexUrl, parseDistrict, type Summary } from './district.ts';
import { parseDistribution } from './distribution.ts';

const melbourne: Summary = {
  id: 'melbourne',
  name: 'Melbourne',
  declared: false,
  leader: '',
  leaderName: '',
  available: false
};
const brighton: Summary = {
  id: 'brighton',
  name: 'Brighton',
  declared: true,
  leader: 'Liberal',
  leaderName: 'James Newbury',
  available: false
};
const fixture = (seat: Summary) => readFileSync(`tests/fixtures/vec/${seat.id}.html`, 'utf8');
function parse(seat: Summary, html = fixture(seat)) {
  return parseDistribution(
    html,
    seat,
    `${indexUrl}/${seat.name}-District-results/${seat.name}-results-distribution`
  ).detail;
}

test('Melbourne: provisional, ballot order, original parties and aligned transfers', () => {
  const result = parse(melbourne);
  assert.equal(result.updated, 'Sunday, 13 December 2026 21:00:10');
  assert.equal(result.declared, false);
  assert.equal(result.leaderName, 'Ellen Sandell');
  assert.equal(result.leader, 'The Greens');
  assert.equal(result.formal, 47176);
  assert.equal(result.candidates.length, 9);
  assert.equal(result.candidates[0].party, '');
  assert.deepEqual(result.candidates[2], {
    name: 'Rob McCathie',
    party: 'Libertarian (formerly Liberal Democrats)',
    votes: 364
  });
  assert.equal(result.rounds.length, 7);
  assert.equal(result.rounds[0].from, 2);
  assert.deepEqual(result.rounds[0].transfers, [36, 54, 0, 57, 8, 21, 112, 13, 63]);
  assert.deepEqual(result.rounds[6].totals, [0, 31907, 0, 0, 0, 0, 15269, 0, 0]);
});

test('Brighton: elected, no update line, continues beyond a primary majority', () => {
  const result = parse(brighton);
  assert.equal(result.updated, '');
  assert.equal(result.declared, true);
  assert(result.candidates[5].votes > result.majority);
  assert.equal(result.rounds.length, 6);
  assert.equal(result.rounds[5].totals[5], 30698);
});

test('reject malformed rows, missing positive transfers and votes to excluded candidates', () => {
  const html = fixture(melbourne);
  for (const invalid of [
    html.replace('<td>54</td>', ''),
    html.replace('>54<', '><'),
    html.replace('>54<', '>0<'),
    html.replace('>Excluded<', '><'),
    html.replace('>18,023<', '>18,024<'),
    html.replace('>18,023</td><td></td>', '>18,023</td><td>1</td>'),
    html.replace('Final Total', 'Progressive total')
  ])
    assert.throws(() => parse(melbourne, invalid));
});

test('a withheld 2CP count does not create a leader or a distribution', () => {
  const { summary, source } = parseDistrict('<h1>Melbourne District results</h1>', {
    summary: melbourne,
    url: indexUrl
  });
  assert.equal(source, null);
  assert.deepEqual(summary, melbourne);
});

test('preserve punctuation, initials and unseparated names', () => {
  assert.equal(displayName("O'NEILL, G. Daniel"), "G. Daniel O'Neill");
  assert.equal(displayName('de VIETRI, Gabrielle'), 'Gabrielle de Vietri');
  assert.equal(displayName('DAVINDER KAUR'), 'Davinder Kaur');
});
