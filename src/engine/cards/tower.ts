// Pakiet „Alchemist's Tower” / „Wieża Alchemika” – druga waluta: Eliksir.
// Część kart kosztuje monety i Eliksir; stos Eliksiru dochodzi do gry sam, gdy w Królestwie
// jest karta z Eliksirem w koszcie.
import type { CardDef } from '../card';
import { isType, potionCost } from '../card';
import { card } from './index';

import { t } from './text';
const isTreasure = (id: string) => isType(card(id), 'treasure');

/** Eliksir – stały stos, gdy w Królestwie są karty z Eliksirem w koszcie. */
export const TOWER_BASICS: CardDef[] = [
  {
    id: 'elixir',
    set: 'basic',
    symbol: 'tower',
    name: t('Elixir', 'Eliksir'),
    text: t('', ''),
    types: ['treasure'],
    cost: 4,
    potions: 1,
    ai: { value: 4, role: 'money' },
  },
];

export const TOWER: CardDef[] = [
  // ---------- bez Eliksiru w koszcie ----------
  {
    id: 'apprentice',
    set: 'tower',
    name: t('Lab Apprentice', 'Czeladnik'),
    text: t(
      'Reveal the top 2 cards of your deck. Put the Treasures into your hand and discard the rest.',
      'Odkryj 2 wierzchnie karty talii. Skarby weź na rękę, resztę odrzuć.',
    ),
    types: ['action'],
    cost: 2,
    plus: { actions: 1 },
    *play(g, p) {
      const top = g.takeTop(p, 2);
      for (const id of top) g.logMsg(p.id, 'log.reveal', { card: '@' + id });
      g.addToHand(p, top.filter(isTreasure));
      g.discardCards(p, top.filter((id) => !isTreasure(id)), false);
    },
    ai: { value: 3, role: 'cantrip' },
  },
  {
    id: 'mortar',
    set: 'tower',
    name: t('Mortar and Pestle', 'Moździerz'),
    text: t('You may trash a Penny or a Hex from your hand.', 'Możesz spalić z ręki Grosz albo Urok.'),
    types: ['action'],
    cost: 2,
    plus: { cards: 1, actions: 1 },
    *play(g, p) {
      const is = yield* g.chooseFromHand(p, {
        prompt: { k: 'prompt.trashUpTo', p: { n: 1 } },
        min: 0,
        max: 1,
        filter: (id) => id === 'copper' || id === 'hex',
        purpose: 'trash',
        source: 'mortar',
      });
      g.trashCards(p, g.takeFromHand(p, is));
    },
    ai: { value: 4, role: 'trash' },
  },
  {
    id: 'crystal',
    set: 'tower',
    name: t('Crystal Ball', 'Kryształowa Kula'),
    text: t(
      'Look at the top 5 cards of your deck. Discard one, put one into your hand and the rest back in any order.',
      'Obejrzyj 5 wierzchnich kart talii. Jedną odrzuć, jedną weź na rękę, resztę odłóż w dowolnej kolejności.',
    ),
    types: ['action'],
    cost: 3,
    plus: { actions: 1 },
    *play(g, p) {
      const top = g.takeTop(p, 5);
      if (!top.length) return;
      if (top.length >= 2) {
        const [d] = yield* g.chooseFromList(p, top, {
          prompt: { k: 'prompt.crystalDiscard' },
          min: 1,
          max: 1,
          purpose: 'discard',
          source: 'crystal',
        });
        g.discardCards(p, top.splice(d, 1));
      }
      const [k] = yield* g.chooseFromList(p, top, {
        prompt: { k: 'prompt.crystalTake' },
        min: 1,
        max: 1,
        purpose: 'take',
        source: 'crystal',
      });
      g.addToHand(p, top.splice(k, 1));
      // reszta na talię: pierwsza wybrana leży na wierzchu, następne pod nią
      const back: string[] = [];
      while (top.length > 1 && new Set(top).size > 1) {
        const [i] = yield* g.chooseFromList(p, top, {
          prompt: { k: 'prompt.crystalOrder', p: { n: back.length + 1 } },
          min: 1,
          max: 1,
          purpose: 'take',
          source: 'crystal',
        });
        back.push(...top.splice(i, 1));
      }
      back.push(...top);
      p.deck.unshift(...back);
    },
    ai: { value: 5, role: 'cantrip' },
  },
  {
    id: 'quicksilver',
    set: 'tower',
    name: t('Quicksilver', 'Rtęć'),
    text: t('If you have an Elixir in play, +2 coins.', 'Jeśli masz w grze Eliksir: +2 monety.'),
    types: ['treasure'],
    cost: 3,
    coins: 1,
    *play(g, p) {
      if (p.play.includes('elixir')) g.turn.coins += 2;
    },
    ai: { value: 3, role: 'money' },
  },
  {
    id: 'vapors',
    set: 'tower',
    name: t('Noxious Vapors', 'Trujące Opary'),
    text: t(
      'Each other player chooses: discard a Treasure, or gain a Hex.',
      'Przeciwnicy wybierają: odrzucają Skarb albo zdobywają Urok.',
    ),
    types: ['action', 'attack'],
    cost: 2,
    potionCost: 1,
    plus: { coins: 3 },
    *play(g, p) {
      yield* g.attack(p, function* (v) {
        const hasTreasure = v.hand.some(isTreasure);
        let discard = false;
        if (hasTreasure) {
          const [o] = yield* g.chooseOptions(
            v,
            [{ k: 'opt.discardTreasure' }, { k: 'opt.gainHex' }],
            1,
            { k: 'prompt.vapors' },
            'vapors',
            { t: 'opts', is: [0] },
          );
          discard = o === 0;
        }
        if (discard) {
          const is = yield* g.chooseFromHand(v, {
            prompt: { k: 'prompt.discardN', p: { n: 1 } },
            min: 1,
            max: 1,
            filter: isTreasure,
            purpose: 'discard',
            source: 'vapors',
          });
          const out = g.takeFromHand(v, is);
          g.discardCards(v, out);
          g.revealFx(p, v, 'vapors', out, out.map(() => 'discard' as const), v.id);
        } else if (g.gain(v, 'hex')) {
          // bez Skarbu na ręce ofiara nie wybierała – widzi skutek też ona
          g.revealFx(p, v, 'vapors', ['hex'], ['gain'], hasTreasure ? v.id : undefined);
        }
      });
    },
    ai: { value: 5, role: 'attack' },
  },
  {
    id: 'alembic',
    set: 'tower',
    name: t('Alembic', 'Alembik'),
    text: t(
      'You may trash a Victory card from your hand. If you do, +{P} and +1 {E}.',
      'Możesz spalić z ręki kartę Zwycięstwa. Jeśli to zrobisz: +{P} i +1 {E}.',
    ),
    types: ['action'],
    cost: 3,
    potionCost: 1,
    plus: { cards: 2, actions: 1 },
    *play(g, p) {
      const isVictory = (id: string) => isType(card(id), 'victory');
      // bot: Zagroda zawsze (1 PZ zamienia się na szmaragd, talia chudnie)
      const home = p.hand.indexOf('homestead');
      const is = yield* g.chooseFromHand(p, {
        prompt: { k: 'prompt.alembic' },
        min: 0,
        max: 1,
        filter: isVictory,
        purpose: 'trash',
        source: 'alembic',
        hint: home >= 0 ? { t: 'cards', is: [home] } : undefined,
      });
      if (!is.length) return;
      g.trashCards(p, g.takeFromHand(p, is));
      g.turn.potions += 1;
      g.addVp(p, 1);
    },
    ai: { value: 7, role: 'cantrip' },
  },
  {
    id: 'cauldron',
    set: 'tower',
    name: t('Bubbling Cauldron', 'Kipiący Kocioł'),
    text: t('If you have an Elixir in hand, +1 Card.', 'Jeśli masz na ręce Eliksir: +1 karta.'),
    types: ['action'],
    cost: 2,
    potionCost: 1,
    plus: { actions: 2, coins: 1, buys: 1 },
    *play(g, p) {
      if (p.hand.includes('elixir')) g.draw(p, 1);
    },
    ai: { value: 5, role: 'village' },
  },

  // ---------- z Eliksirem w koszcie ----------
  {
    id: 'transmute',
    set: 'tower',
    name: t('Transmutation Circle', 'Krąg Transmutacji'),
    text: t(
      'Trash a card from your hand. If it is:\nAction: +2 Actions\nVictory: +2 Cards\nTreasure: +2 coins',
      'Spal kartę z ręki. Jeśli to:\nAkcja: +2 akcje\nZwycięstwo: +2 karty\nSkarb: +2 monety',
    ),
    types: ['action', 'victory'],
    cost: 0,
    potionCost: 1,
    vp: 1,
    *play(g, p) {
      const is = yield* g.chooseFromHand(p, {
        prompt: { k: 'prompt.trashN', p: { n: 1 } },
        min: 1,
        max: 1,
        purpose: 'trash',
        source: 'transmute',
      });
      if (!is.length) return;
      const [id] = g.takeFromHand(p, is);
      g.trashCards(p, [id]);
      const c = card(id);
      // karta wielotypowa daje premię za każdy swój typ
      if (isType(c, 'action')) g.turn.actions += 2;
      if (isType(c, 'victory')) g.draw(p, 2);
      if (isType(c, 'treasure')) g.turn.coins += 2;
    },
    ai: { value: 4, role: 'trash' },
  },
  {
    id: 'retort',
    set: 'tower',
    name: t('Bubbling Retort', 'Retorta'),
    text: t('', ''),
    types: ['action'],
    cost: 2,
    potionCost: 1,
    plus: { cards: 2, actions: 1, buys: 1 },
    ai: { value: 7, role: 'cantrip' },
  },
  {
    id: 'herbgarden',
    set: 'tower',
    name: t('Herb Garden', 'Ogród Ziół'),
    text: t(
      'Worth 1 VP for every 2 Elixirs and cards with an Elixir in their cost you have, in total (round down).',
      'Wart 1 PZ za każde 2 Eliksiry i karty z Eliksirem w koszcie w twojej talii, łącznie (zaokrąglając w dół).',
    ),
    types: ['victory'],
    cost: 2,
    potionCost: 1,
    vpFn: (cards) => Math.floor(cards.filter((id) => id === 'elixir' || potionCost(card(id)) > 0).length / 2),
    ai: { value: 0, role: 'victory' },
  },
  {
    id: 'homunculus',
    set: 'tower',
    name: t('Homunculus', 'Homunkulus'),
    text: t(
      'You may trash a card from your hand and gain a card costing up to 1 more.\n\nWhen someone plays an Attack: you may reveal this and discard a card to be unaffected.',
      'Możesz spalić kartę z ręki i zdobyć kartę droższą maks. o 1.\n\nGdy ktoś zagrywa Atak: możesz pokazać tę kartę z ręki i odrzucić 1 kartę – atak cię nie dotyczy.',
    ),
    types: ['action', 'reaction'],
    cost: 1,
    potionCost: 1,
    plus: { cards: 1 },
    *play(g, p) {
      const is = yield* g.chooseFromHand(p, {
        prompt: { k: 'prompt.homunculus' },
        min: 0,
        max: 1,
        purpose: 'trash',
        source: 'homunculus',
      });
      if (!is.length) return;
      const [id] = g.takeFromHand(p, is);
      g.trashCards(p, [id]);
      const c = card(id);
      const pick = yield* g.choosePile(p, {
        prompt: { k: 'prompt.gainUpTo', p: { n: c.cost + 1 } },
        maxCost: c.cost + 1,
        maxPotion: potionCost(c),
        source: 'homunculus',
      });
      if (pick) g.gain(p, pick);
    },
    *onAttack(g, v) {
      if (!(yield* g.yesNo(v, { k: 'prompt.homunculusReact' }, 'homunculus', true, {
          card: 'homunculus',
          yes: { k: 'yn.reveal' },
          no: { k: 'yn.takeAttack' },
        }))) return false;
      g.logMsg(v.id, 'log.reveal', { card: '@homunculus' });
      const is = yield* g.chooseFromHand(v, {
        prompt: { k: 'prompt.discardN', p: { n: 1 } },
        min: 1,
        max: 1,
        purpose: 'discard',
        source: 'homunculus',
      });
      g.discardCards(v, g.takeFromHand(v, is));
      return true;
    },
    ai: { value: 5, role: 'trash' },
  },
  {
    id: 'brewer',
    set: 'tower',
    name: t('Brewer', 'Warzelnik'),
    text: t(
      'At the end of your turn, if you have an Elixir in play, you may put this card on top of your deck.',
      'Na koniec tury, jeśli masz w grze Eliksir, możesz odłożyć tę kartę na wierzch swojej talii.',
    ),
    types: ['action'],
    cost: 3,
    potionCost: 1,
    plus: { cards: 2, actions: 1, coins: 1 },
    *onCleanup(g, p) {
      if (!p.play.includes('elixir')) return;
      if (!(yield* g.yesNo(p, { k: 'prompt.brewerTop' }, 'brewer', true, {
          card: 'brewer',
          yes: { k: 'yn.onDeck' },
          no: { k: 'yn.leave' },
        }))) return;
      const i = p.play.indexOf('brewer');
      if (i < 0) return;
      p.play.splice(i, 1);
      p.deck.unshift('brewer');
      g.logMsg(p.id, 'log.topdeck', { card: '@brewer' });
    },
    ai: { value: 7, role: 'cantrip' },
  },
  {
    id: 'golem',
    set: 'tower',
    name: t('Clay Golem', 'Gliniany Golem'),
    text: t('', ''),
    types: ['action'],
    cost: 4,
    potionCost: 1,
    plus: { cards: 3, actions: 1, buys: 1 },
    ai: { value: 8, role: 'cantrip' },
  },
  {
    id: 'magnumopus',
    set: 'tower',
    name: t('Magnum Opus', 'Wielkie Dzieło'),
    text: t('Gain a Gold and a Homestead.', 'Zdobądź Złoto i Zagrodę.'),
    types: ['treasure'],
    cost: 5,
    potionCost: 1,
    coins: 3,
    *play(g, p) {
      g.gain(p, 'gold');
      g.gain(p, 'homestead');
    },
    ai: { value: 7, role: 'money' },
  },
];
