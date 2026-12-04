import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTftText } from '../public/js/lib/tft-parser.js';

const known = ['Omen of Light', 'Exalted Orb', 'Divine Orb', 'Omen of Whittling'];

test('lê cabeçalho de liga, quantidade e preço por unidade', () => {
  const { entries } = parseTftText('WTS Forbidden Rites SC\n20x Omen of Light 3 div each', { knownNames: known });
  assert.equal(entries.length, 1);
  const e = entries[0];
  assert.equal(e.league, 'Forbidden Rites');
  assert.equal(e.item, 'Omen of Light');
  assert.equal(e.qty, 20);
  assert.equal(e.unitPrice, 3);
  assert.equal(e.currency, 'divine');
  assert.equal(e.matched, true);
});

test('preço total vira preço unitário', () => {
  const { entries } = parseTftText('300 Exalted Orb 1 div total', { knownNames: known, defaultLeague: 'Forbidden Rites' });
  assert.equal(entries[0].qty, 300);
  assert.ok(Math.abs(entries[0].unitPrice - 1 / 300) < 1e-9);
});

test('plural é normalizado e base desconhecida é marcada para revisão', () => {
  const { entries } = parseTftText('WTS 10 Omens of Whittling 150ex', { knownNames: known });
  assert.equal(entries[0].item, 'Omen of Whittling');
  assert.equal(entries[0].needsReview, true);
  assert.equal(entries[0].currency, 'exalted');
});

test('serviço é classificado e nome de usuário é descartado', () => {
  const { entries } = parseTftText('Fulano — 10/09/2026 14:32\n[14:33] Fulano: WTS Atlas completion service 15 div', { knownNames: known });
  assert.equal(entries.length, 1);
  assert.equal(entries[0].kind, 'service');
  assert.ok(!entries[0].raw.includes('Fulano'));
});

test('linhas sem preço são ignoradas', () => {
  const { entries, skipped } = parseTftText('alguém tem omen?\nPM me', { knownNames: known });
  assert.equal(entries.length, 0);
  assert.equal(skipped.length, 2);
});

test('sem quantidade, o preço vale para o item/serviço inteiro', () => {
  const { entries } = parseTftText('Pinnacle boss kill service 20 div', { knownNames: known });
  assert.equal(entries[0].basis, 'each');
  assert.equal(entries[0].unitPrice, 20);
});

test('título de serviço vale para as linhas seguintes e faixas de nível são mantidas', () => {
  const text = 'WTS\nBOSS CARRY/LEVELING\nForbidden rites league\nany act 1-3  200 divines per act\nLevels 60-70 30 divines each\nhttps://discord.com/channels/1/2';
  const { entries, skipped } = parseTftText(text, { knownNames: known });
  assert.equal(entries.length, 2);
  assert.ok(entries.every(e => e.kind === 'service' && e.league === 'Forbidden Rites' && e.qty === null));
  assert.equal(entries[0].item, 'BOSS CARRY/LEVELING — any act 1-3 (por act)');
  assert.equal(entries[0].unitPrice, 200);
  assert.equal(entries[1].item, 'BOSS CARRY/LEVELING — Levels 60-70');
  assert.ok(skipped.some(s => s.startsWith('https://')));
});

test('base branca vira raridade normal, não corrompida, com nome da base', () => {
  const { entries } = parseTftText('WTS Softcore\n30x White Heavy Belt =4 div\nilvl 82 white utility belt x10 3 div each\n@Alguem WTB Heavy Belt', { knownNames: known });
  assert.equal(entries.length, 2);
  assert.deepEqual([entries[0].item, entries[0].rarity, entries[0].corrupted, entries[0].qty], ['Heavy Belt', 'normal', false, 30]);
  assert.deepEqual([entries[1].item, entries[1].ilvl], ['Utility Belt', 82]);
});
