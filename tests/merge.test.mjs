// Tests de la fusion iPhone ↔ PC. À lancer avec : node --test tests/merge.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { merge, sameData } from '../js/merge.js';

// ---------- Petites fabriques de données ----------

const day = (n) => `2026-12-${String(n).padStart(2, '0')}T10:00:00.000Z`;

// Une carte. review = jour de la dernière révision (null = jamais vue), reps = nombre de révisions.
function card(id, { word = id, definition = `def ${id}`, review = null, reps = review ? 1 : 0, ...rest } = {}) {
  return {
    id, word, definition, created: day(1),
    introduced: review ? day(review) : null,
    fsrs: { due: day(28), stability: reps, difficulty: 5, reps, lapses: 0, state: review ? 2 : 0,
      last_review: review ? day(review) : null },
    ...rest,
  };
}
const base = (cards, more = {}) => ({ version: 1, settings: { newPerDay: 20, lastBackup: null }, cards, ...more });
const ids = (data) => data.cards.map((c) => c.id);

// ---------- Une vérification par règle ----------

test('les cartes ajoutées de chaque côté sont toutes gardées, fichier partagé en premier', () => {
  assert.deepEqual(ids(merge(base([card('a'), card('b')]), base([card('c'), card('a')]))), ['c', 'a', 'b']);
});

test('texte modifié : la modification la plus récente gagne, dans les deux sens', () => {
  const old = base([card('a', { definition: 'ancienne', edited: day(3) })]);
  const recent = base([card('a', { definition: 'récente', edited: day(5) })]);
  assert.equal(merge(old, recent).cards[0].definition, 'récente');
  assert.equal(merge(recent, old).cards[0].definition, 'récente');
});

test('texte modifié d\'un seul côté : une carte sans date de modification compte comme jamais modifiée', () => {
  const v1 = base([card('a', { definition: 'ancienne' })]);
  const recent = base([card('a', { definition: 'récente', edited: day(5) })]);
  assert.equal(merge(v1, recent).cards[0].definition, 'récente');
  assert.equal(merge(recent, v1).cards[0].definition, 'récente');
});

test('images : elles suivent le texte le plus récent, ajout comme retrait', () => {
  const without = base([card('a', { edited: day(3) })]);
  const added = base([card('a', { edited: day(5), definitionImage: 'i.jpg' })]);
  const removed = base([card('a', { edited: day(6) })]);
  assert.equal(merge(without, added).cards[0].definitionImage, 'i.jpg');
  assert.equal(merge(added, without).cards[0].definitionImage, 'i.jpg');
  assert.equal(merge(removed, added).cards[0].definitionImage, undefined);
  assert.equal(merge(added, removed).cards[0].definitionImage, undefined);
});

test('même texte mais images différentes : les deux cartes restent', () => {
  const a = base([card('x', { word: 'Quel montage ?', definition: 'AOP', wordImage: '1.jpg' })]);
  const b = base([card('y', { word: 'Quel montage ?', definition: 'AOP', wordImage: '2.jpg' })]);
  assert.equal(merge(a, b).cards.length, 2);
});

test('progression : la révision la plus récente gagne, dans les deux sens', () => {
  const old = base([card('a', { review: 4, reps: 1 })]);
  const recent = base([card('a', { review: 6, reps: 2 })]);
  assert.equal(merge(old, recent).cards[0].fsrs.reps, 2);
  assert.equal(merge(recent, old).cards[0].fsrs.reps, 2);
});

test('texte modifié ici et carte révisée là-bas : les deux sont gardés', () => {
  const edited = base([card('a', { definition: 'corrigée', edited: day(5) })]);
  const reviewed = base([card('a', { review: 6 })]);
  for (const result of [merge(edited, reviewed), merge(reviewed, edited)]) {
    assert.equal(result.cards[0].definition, 'corrigée');
    assert.equal(result.cards[0].fsrs.last_review, day(6));
    assert.equal(result.cards[0].edited, day(5));
  }
});

test('introduced : la date la plus ancienne', () => {
  const a = base([card('a', { review: 6, introduced: day(6) })]);
  const b = base([card('a', { review: 4, introduced: day(4) })]);
  assert.equal(merge(a, b).cards[0].introduced, day(4));
  assert.equal(merge(b, a).cards[0].introduced, day(4));
});

test('carte supprimée : elle ne revient pas, même révisée ou modifiée ailleurs', () => {
  const gone = base([], { deleted: { a: day(5) } });
  const alive = base([card('a', { review: 8, edited: day(9) })]);
  for (const result of [merge(gone, alive), merge(alive, gone)]) {
    assert.deepEqual(result.cards, []);
    assert.deepEqual(result.deleted, { a: day(5) });
  }
});

test('appareil vide sans suppression notée : il reçoit tout, il n\'efface rien', () => {
  assert.deepEqual(ids(merge(base([]), base([card('a'), card('b')]))), ['a', 'b']);
});

test('même mot et même définition importés des deux côtés : une seule carte, la plus révisée', () => {
  const a = base([card('x', { word: 'Chat', definition: 'félin' })]);
  const b = base([card('y', { word: 'chat ', definition: 'félin', review: 5, reps: 3 })]);
  for (const result of [merge(a, b), merge(b, a)]) {
    assert.deepEqual(ids(result), ['y']);
    assert.equal(result.deleted, undefined, 'un doublon retiré n\'est pas noté comme supprimé');
  }
});

test('même mot mais définitions différentes : les deux cartes restent', () => {
  const a = base([card('x', { word: 'avocat', definition: 'fruit' })]);
  const b = base([card('y', { word: 'avocat', definition: 'métier' })]);
  assert.equal(merge(a, b).cards.length, 2);
});

test('réglage : le changement le plus récent gagne ; dernière sauvegarde : la plus récente', () => {
  const a = base([]); a.settings = { newPerDay: 10, edited: day(5), lastBackup: day(2) };
  const b = base([]); b.settings = { newPerDay: 30, edited: day(4), lastBackup: day(6) };
  for (const result of [merge(a, b), merge(b, a)]) {
    assert.equal(result.settings.newPerDay, 10);
    assert.equal(result.settings.lastBackup, day(6));
  }
});

test('restauration : elle remplace tout, partout', () => {
  const restored = base([card('a')], { resetAt: day(9) });
  const before = base([card('a', { review: 8 }), card('b')], { deleted: { c: day(3) } });
  for (const result of [merge(restored, before), merge(before, restored)]) {
    assert.deepEqual(ids(result), ['a']);
    assert.equal(result.cards[0].fsrs.last_review, null);
    assert.equal(result.resetAt, day(9));
  }
});

test('après une même restauration, les deux côtés fusionnent de nouveau normalement', () => {
  const a = base([card('a'), card('b')], { resetAt: day(9) });
  const b = base([card('a'), card('c')], { resetAt: day(9) });
  assert.deepEqual(ids(merge(a, b)).sort(), ['a', 'b', 'c']);
});

test('égalité parfaite : le fichier partagé gagne', () => {
  const local = base([card('a', { definition: 'ici', edited: day(5) })]);
  const remote = base([card('a', { definition: 'fichier', edited: day(5) })]);
  assert.equal(merge(local, remote).cards[0].definition, 'fichier');
});

// ---------- Propriétés générales ----------

const phone = () => base([
  card('a', { definition: 'modifiée', edited: day(7) }), card('b', { review: 6, reps: 4 }), card('p1'),
  card('d1', { word: 'chat', definition: 'félin', review: 3, reps: 2 }),
], { deleted: { z: day(4) } });
const pc = () => base([
  card('d2', { word: 'chat', definition: 'félin' }), card('b', { review: 5, reps: 3 }),
  card('a', { review: 8 }), card('z', { review: 9 }), card('q1'),
]);

test('fusionner deux fois ne change plus rien', () => {
  const once = merge(phone(), pc());
  assert.ok(sameData(merge(once, pc()), once));
  assert.ok(sameData(merge(once, once), once));
});

test('les deux appareils finissent identiques', () => {
  const onPhone = merge(phone(), pc());          // l'iPhone lit le fichier du PC, puis l'envoie
  const onPc = merge(pc(), onPhone);             // le PC lit ce que l'iPhone a envoyé
  assert.ok(sameData(onPc, onPhone));
  assert.deepEqual(ids(onPc).sort(), ['a', 'b', 'd1', 'p1', 'q1']);
});

test('les données reçues ne sont pas modifiées', () => {
  const a = phone(); const b = pc();
  merge(a, b);
  assert.deepEqual(a, phone());
  assert.deepEqual(b, pc());
});

test('sameData ignore l\'ordre des champs, mais voit une vraie différence', () => {
  assert.ok(sameData({ a: 1, b: { c: 2, d: 3 } }, { b: { d: 3, c: 2 }, a: 1 }));
  assert.ok(!sameData(base([card('a')]), base([card('a', { review: 2 })])));
});
