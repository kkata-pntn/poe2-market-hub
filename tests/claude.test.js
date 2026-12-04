// Testa só a conversão da resposta do Claude (sem chamar a API — nada é cobrado).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toEntries } from '../server/claude.js';

const byId = new Map([['m1', { id: 'm1', text: '30x White Heavy Belt =4 div', postedAt: '2026-12-01' }]]);
const base = { messageId: 'm1', mode: 'WTS', kind: 'bulk', qty: 30, price: 4, currency: 'divine', rarity: 'normal', ilvl: null, corrupted: false, league: null, confidence: 'alta', note: '' };

test('preço total vira preço por unidade e mantém filtros da base', () => {
  const [e] = toEntries([{ ...base, item: 'Heavy Belt', basis: 'total' }], byId, { defaultLeague: 'Forbidden Rites' });
  assert.equal(e.unitPrice, 4 / 30);
  assert.equal(e.rarity, 'normal');
  assert.equal(e.corrupted, false);
  assert.equal(e.league, 'Forbidden Rites');
  assert.equal(e.sourceMessageId, 'm1');
  assert.equal(e.parsedBy, 'claude');
});

test('reconhece nome do poe.ninja e marca confiança baixa para revisão', () => {
  const [e] = toEntries([{ ...base, item: 'Omens of Light', basis: 'each', confidence: 'baixa', rarity: null }], byId, { knownNames: ['Omen of Light'] });
  assert.equal(e.item, 'Omen of Light');
  assert.equal(e.matched, true);
  assert.equal(e.needsReview, true);
});

test('descarta entradas de mensagens desconhecidas ou sem preço', () => {
  assert.equal(toEntries([{ ...base, item: 'X', basis: 'each', messageId: 'nope' }], byId).length, 0);
  assert.equal(toEntries([{ ...base, item: 'X', basis: 'each', price: 0 }], byId).length, 0);
});
