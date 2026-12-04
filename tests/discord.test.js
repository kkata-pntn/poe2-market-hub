import { test } from 'node:test';
import assert from 'node:assert/strict';
import { messageText } from '../server/discord.js';

test('mensagem encaminhada: usa o conteúdo do snapshot', () => {
  const m = { content: '', message_snapshots: [{ message: { content: 'WTS 20x Omen of Light 3 div each', embeds: [] } }] };
  assert.equal(messageText(m), 'WTS 20x Omen of Light 3 div each');
});

test('mensagem normal + embed', () => {
  const m = { content: 'olha isso', embeds: [{ title: 'WTS', description: '10x Omen 1 div each' }] };
  assert.equal(messageText(m), 'olha isso\nWTS\n10x Omen 1 div each');
});
