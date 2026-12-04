import { test } from 'node:test';
import assert from 'node:assert/strict';
import { linkForBulkEntry } from '../public/js/lib/trade.js';

test('link de trade da base com raridade normal e não corrompido', () => {
  const url = linkForBulkEntry('Forbidden Rites', { item: 'Heavy Belt', rarity: 'normal', corrupted: false, ilvl: null }, new Map());
  const q = JSON.parse(decodeURIComponent(url.split('?q=')[1])).query;
  assert.equal(q.type, 'Heavy Belt');
  assert.equal(q.filters.type_filters.filters.rarity.option, 'normal');
  assert.equal(q.filters.misc_filters.filters.corrupted.option, 'false');
});
