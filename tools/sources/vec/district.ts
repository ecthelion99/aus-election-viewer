import assert from 'node:assert/strict';
import { load, type CheerioAPI } from 'cheerio';

export const indexUrl =
  'https://www.vec.vic.gov.au/results/2026-results/district-election-page/results-by-district';

export interface Summary {
  id: string;
  name: string;
  declared: boolean;
  leader: string;
  leaderName: string;
  available: boolean;
}

export function clean(text: string) {
  return text.replace(/\s+/g, ' ').trim();
}

export function count(text: string) {
  assert(/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(text), `Invalid vote count: "${text}"`);
  const value = Number(text.replaceAll(',', ''));
  assert(Number.isSafeInteger(value));
  return value;
}

export function displayName(label: string) {
  // VEC prints family names first, usually in capitals. Preserve given names,
  // initials and explicitly lower-case particles. Some names have no comma.
  const [family, given] = clean(label).split(/,\s*/, 2);
  assert(family, 'Missing candidate name');
  const surname = family.replace(/\p{L}+/gu, (word) => {
    if (word === word.toLowerCase()) return word;
    return (word[0].toUpperCase() + word.slice(1).toLowerCase()).replace(
      /^(Mc|Mac)(\p{L})/u,
      (_, prefix, initial) => prefix + initial.toUpperCase()
    );
  });
  return given ? `${given} ${surname}` : surname;
}

export function lastUpdated($: CheerioAPI) {
  for (const p of $('p').toArray()) {
    const match = clean($(p).text()).match(/^Last updated:\s*(.+)$/i);
    if (match) return match[1];
  }
  // Declared pages omit the update line.
  return '';
}

export function parseIndex(html: string) {
  const $ = load(html);
  // Tablet cards duplicate the district list. Use the desktop links only.
  const districts = $('a.results-area-link[data-area-type="district"]')
    .toArray()
    .map((element) => {
      const link = $(element);
      const label = clean(link.attr('data-area-name') ?? '');
      assert(label.endsWith(' District'), `Unexpected district label: ${label}`);
      const name = label.slice(0, -' District'.length);
      const id = name.toLowerCase().replaceAll(' ', '-');
      assert(/^[a-z]+(-[a-z]+)*$/.test(id), `Unexpected district ID: ${id}`);
      const href = link.attr('href');
      assert(href, `Missing link for ${name}`);
      const url = new URL(href, indexUrl).href;
      assert.equal(url.toLowerCase(), `${indexUrl}/${id}-district-results`);
      const elected = clean(link.find('.results-area__elected-name').text());
      const summary: Summary = {
        id,
        name,
        declared: !!elected,
        available: false,
        leader: elected.split(/,\s*/).slice(2).join(', '),
        leaderName: elected ? displayName(elected) : ''
      };
      return { summary, url };
    });
  assert.equal(districts.length, 88, 'Expected 88 VEC district links');
  assert.equal(new Set(districts.map((d) => d.summary.id)).size, 88, 'Duplicate district ID');
  const official = $('[aria-label="Declared / Final"]').attr('aria-valuenow');
  if (official) assert.equal(districts.filter((d) => d.summary.declared).length, count(official));
  const updated = lastUpdated($);
  assert(updated, 'Index has no update timestamp');
  return { updated, districts };
}

export function parseDistrict(html: string, district: { summary: Summary; url: string }) {
  const $ = load(html);
  const { summary, url } = district;
  assert.equal(
    clean($('h1').text()).toLowerCase(),
    `${summary.name.toLowerCase()} district results`
  );
  const href = $('a#DistributionsLink').attr('href');
  if (href) {
    const source = new URL(href, url).href;
    assert.equal(source.toLowerCase(), `${url.toLowerCase()}/${summary.id}-results-distribution`);
    return { summary, source };
  }

  // A 2CP lead is only an indication, never a declaration or a transfer row.
  const table = $('[data-results-section="two-candidate-pref-results"]').parent().find('table');
  if (!summary.declared && table.length) {
    const headers = table
      .find('thead th')
      .toArray()
      .map((th) => clean($(th).text()));
    assert.deepEqual(headers.slice(0, 3), ['Party', 'Candidate', 'Preferred votes']);
    const pair = table
      .find('tbody tr')
      .toArray()
      .map((row) => {
        const [leader, name, votes] = $(row)
          .children('td')
          .toArray()
          .map((td) => clean($(td).text()));
        return { leader, leaderName: displayName(name), votes: count(votes) };
      });
    assert.equal(pair.length, 2);
    if (pair[0].votes !== pair[1].votes) {
      const { leader, leaderName } = pair[0].votes > pair[1].votes ? pair[0] : pair[1];
      return { summary: { ...summary, leader, leaderName }, source: null };
    }
  }
  return { summary, source: null };
}
