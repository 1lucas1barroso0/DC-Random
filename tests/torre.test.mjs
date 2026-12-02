import assert from 'node:assert/strict';
import test from 'node:test';
import { available, compatibleDraft, conceptToSheet, currentConcept, normalizeDraft, settle } from '../app/concept.mjs';
import { dcEntries } from '../app/dc-data.mjs';
import { categoryById } from '../app/dc-data.mjs';
import { tiers } from '../app/entropy-data.mjs';
import { calculate, newSheet } from '../app/entropy.mjs';
import { randomIndex } from '../app/randomness.mjs';
import { createBackup, parseBackup } from '../app/storage.mjs';
import { randomPool } from '../app/views.mjs';

test('a rejeição da cauda evita viés para um tamanho que não divide 2³²', () => {
  const samples = [0xffffffff, 10];
  const cryptoProvider = { getRandomValues(buffer) { buffer[0] = samples.shift(); } };
  assert.equal(randomIndex(3, cryptoProvider), 1);
  assert.equal(samples.length, 0);
});

test('a união tem registros únicos e todo recorte recebe as categorias que anuncia', () => {
  assert.equal(new Set(dcEntries.map(({ id }) => id)).size, dcEntries.length);
  for (const entry of dcEntries) {
    assert.ok(Object.hasOwn(categoryById, entry.category));
    assert.equal(new URL(entry.url).protocol, 'https:');
  }
  const current = randomPool('all', 'current');
  assert.ok(current.length > 130);
  assert.ok(current.every((row) => row.current));
  assert.ok(randomPool('all', 'all').length > current.length);
  assert.ok(randomPool('issues', 'current').some((row) => row.name.endsWith('#25')));
});

test('o Tier define os valores-base em uma ficha vazia', () => {
  for (const [tier, data] of Object.entries(tiers)) {
    const values = calculate(newSheet({ tier }));
    assert.deepEqual(
      [values.budget, values.maxDeterm, values.defense, values.attack, values.die, values.initiative],
      [data.pax, data.determ, data.defense, data.attack, data.die, 10],
    );
  }
});

test('orçamento e passivas aplicam compra, kit gratuito e equipamento em uso', () => {
  const sheet = newSheet({
    name: 'Tide', origin: 'atlante', archetype: 'emissario-da-paz', freePower: 'superforca',
    attrs: { Resistência: 3, Precisão: 3 }, determinationPax: 2,
    powers: [{ key: 'superforca', grade: 2 }, { key: 'resistencia-aprimorada', grade: 1 }],
    equipment: [{ key: 'traje-reforcado-com-kevlar', equipped: true }],
  });
  const stats = calculate(sheet);
  assert.equal(stats.spent, 22);
  assert.equal(stats.attrs.Potência, 4);
  assert.equal(stats.attrs.Resistência, 5);
  assert.equal(stats.maxDeterm, 19);
  assert.equal(stats.rd, 2);
  assert.equal(stats.defense, 17);
  assert.equal(stats.attack, 4);
  assert.deepEqual(stats.errors, []);
});

test('detecta limite de Grau, acesso fora da Origem e orçamento excedido', () => {
  const sheet = newSheet({
    origin: 'humano', attrs: { Mente: 9 }, powers: [{ key: 'superforca', grade: 2 }, { key: 'exoesqueleto', grade: 5 }],
  });
  const { errors } = calculate(sheet);
  for (const match of [/Mente/, /fora do kit permitido/, /excede o Grau/, /orçamento/]) {
    assert.ok(errors.some((message) => match.test(message)), match.source);
  }
});

test('um giro isolado preenche somente a roleta e respeita escolhas fixadas', () => {
  const draft = normalizeDraft();
  const first = settle(draft, 'origin', 'humano');
  assert.deepEqual(first.picks, { origin: 'humano' });
  assert.equal(currentConcept(first), null);
  first.locks = ['origin'];
  for (const element of available(first, 'power')) {
    const result = settle(first, 'power', element.key);
    assert.equal(result.picks.origin, 'humano');
    assert.ok(compatibleDraft(result));
  }
});

test('conceitos completos das quinze origens chegam como rascunhos coerentes em todos os tiers', () => {
  const draft = normalizeDraft({ expansion: true, ref: 'places:themyscira' });
  for (const option of available(draft, 'origin')) {
    for (const tier of Object.keys(tiers)) {
      const fixed = { ...draft, tier, picks: { origin: option.key }, locks: ['origin'] };
      const rolled = settle(fixed);
      const idea = currentConcept(rolled);
      const sheet = conceptToSheet(rolled);
      assert.ok(idea?.city?.name);
      assert.equal(sheet.origin, option.key);
      assert.equal(sheet.tier, tier);
      assert.equal(sheet.place, idea.city.name);
      assert.ok(sheet.inspiration.includes(fixed.ref));
      assert.deepEqual(calculate(sheet).errors, []);
    }
  }
});

test('importar um backup preserva a ficha sem substituir a original', () => {
  const sheet = newSheet({ name: 'Vigília', attrs: { Mente: 6 }, scene: { points: 2, conditions: ['Cansado'] } });
  const [copy] = parseBackup(createBackup([sheet]));
  assert.notEqual(copy.id, sheet.id);
  assert.deepEqual(copy.attrs, sheet.attrs);
  assert.deepEqual(copy.scene, sheet.scene);
  assert.throws(() => parseBackup(createBackup([sheet, sheet])), /duplicados/);
});
