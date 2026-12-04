// Pakiet „Dragon's Hoard” / „Skarbiec Smoka” – drogie skarby, skarby z efektami,
// żetony Punktów Zwycięstwa i smocze ataki. Do tego dwa dodatkowe stosy stałe:
// Smocze Złoto i Pałac (dokładane do gry, gdy w Królestwie są karty Skarbca).
import type { CardDef } from '../card';
import { isType, potionCost } from '../card';
import { card } from './index';

import { t } from './text';
const isTreasure = (id: string) => isType(card(id), 'treasure');

/** Dodatkowe stosy stałe Skarbca. */
export const HOARD_BASICS: CardDef[] = [
  {
    id: 'dragongold',
    set: 'basic',
    symbol: 'hoard',
    name: t('Dragon Gold', 'Smocze Złoto'),
    text: t('', ''),
    types: ['treasure'],
    cost: 9,
    coins: 5,
    ai: { value: 9, role: 'money' },
  },
  {
    id: 'palace',
    set: 'basic',
    symbol: 'hoard',
    name: t('Palace', 'Pałac'),
    text: t('', ''),
    types: ['victory'],
    cost: 11,
    vp: 10,
    ai: { value: 0, role: 'victory' },
  },
];

export const HOARD: CardDef[] = [
  // ---------- koszt 2 ----------
  {
    id: 'hoardrat',
    set: 'hoard',
    name: t('Hoard Rat', 'Szczur ze Skarbca'),
    text: t(
      'Reveal the top card of your deck. If it is a Treasure, put it into your hand; otherwise discard it.',
      'Odkryj wierzchnią kartę talii. Jeśli to Skarb, weź ją na rękę; w przeciwnym razie ją odrzuć.',
    ),
    types: ['action'],
    cost: 2,
    plus: { actions: 2 },
    *play(g, p) {
      const [id] = g.takeTop(p, 1);
      if (!id) return;
      g.logMsg(p.id, 'log.reveal', { card: '@' + id });
      if (isTreasure(id)) g.addToHand(p, [id]);
      else g.discardCards(p, [id], false);
    },
    ai: { value: 4, role: 'village' },
  },

  // ---------- koszt 3 ----------
  {
    id: 'clerk',
    set: 'hoard',
    name: t('Tally Clerk', 'Rachmistrz'),
    text: t('', ''),
    types: ['action'],
    cost: 2,
    plus: { buys: 1, coins: 2 },
    ai: { value: 4, role: 'money' },
  },
  {
    id: 'moneychanger',
    set: 'hoard',
    name: t('Moneychanger', 'Kantor'),
    text: t(
      'You may trash any number of Treasures from your hand. + coins equal to their total value, plus 1 per card trashed.',
      'Możesz spalić dowolną liczbę Skarbów z ręki. Dostajesz tyle monet, ile były warte, plus 1 za każdą spaloną kartę.',
    ),
    types: ['action'],
    cost: 4,
    *play(g, p) {
      const is = yield* g.chooseFromHand(p, {
        prompt: { k: 'prompt.trashTreasures' },
        min: 0,
        max: p.hand.length,
        filter: isTreasure,
        purpose: 'trash',
        source: 'moneychanger',
        // boty palą Grosze
        hint: { t: 'cards', is: p.hand.flatMap((id, i) => (id === 'copper' ? [i] : [])) },
      });
      if (!is.length) return;
      const out = g.takeFromHand(p, is);
      g.trashCards(p, out);
      g.turn.coins += out.reduce((n, id) => n + (card(id).coins ?? 0) + 1, 0);
    },
    ai: { value: 4, role: 'trash' },
  },

  // ---------- koszt 4 ----------
  {
    id: 'gildedscale',
    set: 'hoard',
    name: t('Gilded Scale', 'Złota Łuska'),
    text: t('', ''),
    types: ['treasure'],
    cost: 2,
    coins: 1,
    plus: { buys: 1 },
    ai: { value: 4, role: 'money' },
  },
  {
    id: 'wyrmling',
    set: 'hoard',
    name: t('Wyrmling', 'Smoczątko'),
    text: t(
      'Each other player discards a Hex or gains a Penny and a Hex.',
      'Przeciwnicy odrzucają Urok albo zdobywają Grosz i Urok.',
    ),
    types: ['action', 'attack'],
    cost: 5,
    plus: { coins: 1 },
    *play(g, p) {
      yield* g.attack(p, function* (v) {
        // z Urokiem na ręce ofiara wybiera (bot: odrzuca Urok)
        const chose = v.hand.includes('hex');
        if (chose) {
          const discard = yield* g.yesNo(v, { k: 'prompt.wyrmling' }, 'wyrmling', true, {
            card: 'hex',
            yes: { k: 'yn.discardHex' },
            no: { k: 'yn.pennyHex' },
          });
          if (discard) {
            const out = g.takeFromHand(v, [v.hand.indexOf('hex')]);
            g.discardCards(v, out);
            g.revealFx(p, v, 'wyrmling', out, ['discard'], v.id);
            return;
          }
        }
        const got = ['copper', 'hex'].filter((id) => g.gain(v, id));
        g.revealFx(p, v, 'wyrmling', got, got.map(() => 'gain' as const), chose ? v.id : undefined);
      });
    },
    ai: { value: 6, role: 'attack' },
  },
  {
    id: 'gemcutter',
    set: 'hoard',
    name: t('Gem Cutter', 'Szlifierz'),
    text: t(
      'Trash a card from your hand. +1 {E} for every 2 coins it costs (round down).',
      'Spal kartę z ręki. Zdobądź tyle {E}, ile wynosi jej koszt podzielony na 2 (w dół).',
    ),
    types: ['action'],
    cost: 4,
    plus: { emeralds: 1 },
    *play(g, p) {
      const is = yield* g.chooseFromHand(p, {
        prompt: { k: 'prompt.trashN', p: { n: 1 } },
        min: 1,
        max: 1,
        purpose: 'trash',
        source: 'gemcutter',
      });
      if (!is.length) return;
      const [id] = g.takeFromHand(p, is);
      g.trashCards(p, [id]);
      const n = Math.floor(card(id).cost / 2);
      if (n) g.addVp(p, n);
    },
    ai: { value: 5, role: 'trash' },
  },
  {
    id: 'tribute',
    set: 'hoard',
    name: t("Dragon's Tribute", 'Smocza Danina'),
    text: t(
      'Each other player gains a Penny onto their deck.',
      'Przeciwnicy zdobywają Grosz na wierzch swojej talii.',
    ),
    types: ['action', 'attack'],
    cost: 4,
    plus: { coins: 2 },
    *play(g, p) {
      yield* g.attack(p, function* (v) {
        if (g.gain(v, 'copper', 'deck')) g.revealFx(p, v, 'tribute', ['copper'], ['gainDeck']);
      });
    },
    ai: { value: 4, role: 'attack' },
  },

  {
    id: 'grotto',
    set: 'hoard',
    name: t("Dragon's Grotto", 'Smocza Grota'),
    text: t('', ''),
    types: ['action'],
    cost: 4,
    plus: { coins: 2, emeralds: 1 },
    ai: { value: 5, role: 'money' },
  },

  // ---------- koszt 5 ----------
  {
    id: 'ancientcoin',
    set: 'hoard',
    name: t('Ancient Coin', 'Pradawna Moneta'),
    text: t('', ''),
    types: ['treasure', 'victory'],
    cost: 5,
    coins: 2,
    vp: 1,
    ai: { value: 5, role: 'money' },
  },
  {
    id: 'strongroom',
    set: 'hoard',
    name: t('Strongroom', 'Skrytka'),
    text: t(
      'Discard any number of cards for +1 coin each.',
      'Odrzuć dowolną liczbę kart; za każdą +1 moneta.',
    ),
    types: ['action'],
    cost: 5,
    plus: { cards: 2 },
    *play(g, p) {
      const is = yield* g.chooseFromHand(p, {
        prompt: { k: 'prompt.discardForCoins' },
        min: 0,
        max: p.hand.length,
        purpose: 'discardFor',
        source: 'strongroom',
      });
      if (!is.length) return;
      g.discardCards(p, g.takeFromHand(p, is));
      g.turn.coins += is.length;
    },
    ai: { value: 6, role: 'draw' },
  },
  {
    id: 'mint',
    set: 'hoard',
    name: t('Royal Mint', 'Mennica'),
    text: t(
      'You may reveal a Treasure from your hand. Gain a copy of it.\n\nWhen you buy this, trash all Treasures you have in play.',
      'Możesz pokazać Skarb z ręki. Zdobądź taki sam.\n\nGdy kupujesz tę kartę, spal wszystkie swoje zagrane Skarby.',
    ),
    types: ['action'],
    cost: 5,
    *play(g, p) {
      const is = yield* g.chooseFromHand(p, {
        prompt: { k: 'prompt.copyTreasure' },
        min: 0,
        max: 1,
        filter: isTreasure,
        purpose: 'take',
        source: 'mint',
      });
      if (is.length) g.gain(p, p.hand[is[0]]);
    },
    onBuy(g, p) {
      const out = p.play.filter(isTreasure);
      if (!out.length) return;
      p.play = p.play.filter((id) => !isTreasure(id));
      g.trashCards(p, out);
    },
    ai: { value: 4, role: 'gain' },
  },
  {
    id: 'altar',
    set: 'hoard',
    name: t('Dragon Mother', 'Smocza Mama'),
    text: t('Discard 2 cards.', 'Odrzuć 2 karty.'),
    types: ['action'],
    cost: 5,
    plus: { cards: 2, actions: 2, buys: 1, coins: 1 },
    *play(g, p) {
      const n = Math.min(2, p.hand.length);
      if (!n) return;
      const is = yield* g.chooseFromHand(p, {
        prompt: { k: 'prompt.discardN', p: { n } },
        min: n,
        max: n,
        purpose: 'discard',
        source: 'altar',
      });
      g.discardCards(p, g.takeFromHand(p, is));
    },
    ai: { value: 7, role: 'village' },
  },
  {
    id: 'map',
    set: 'hoard',
    name: t('Treasure Map', 'Mapa Skarbu'),
    text: t(
      'Reveal cards from your deck until you reveal a Treasure. Discard the other cards and play that Treasure.',
      'Odkrywaj karty z talii, aż trafisz na Skarb. Pozostałe odrzuć, a ten Skarb zagraj.',
    ),
    types: ['treasure'],
    cost: 4,
    coins: 1,
    *play(g, p) {
      const other: string[] = [];
      for (;;) {
        const [id] = g.takeTop(p, 1);
        if (!id) break;
        g.logMsg(p.id, 'log.reveal', { card: '@' + id });
        if (isTreasure(id)) {
          g.discardCards(p, other, false);
          p.play.push(id);
          g.logMsg(p.id, 'log.play', { card: '@' + id });
          yield* g.resolve(p, id);
          return;
        }
        other.push(id);
      }
      g.discardCards(p, other, false);
    },
    ai: { value: 6, role: 'money' },
  },
  {
    id: 'lair',
    set: 'hoard',
    name: t("Dragon's Lair", 'Smocze Leże'),
    text: t(
      'Worth 1 VP for every 5 Treasure cards you have (round down).',
      'Warte 1 PZ za każde 5 kart Skarbów w twojej talii (zaokrąglając w dół).',
    ),
    types: ['victory'],
    cost: 5,
    vpFn: (cards) => Math.floor(cards.filter((id) => isType(card(id), 'treasure')).length / 5),
    ai: { value: 0, role: 'victory' },
  },

  // ---------- koszt 6–7 ----------
  {
    id: 'hoardkey',
    set: 'hoard',
    name: t('Hoard Key', 'Klucz do Skarbca'),
    text: t(
      'Worth 1 coin for each kind of Treasure played this turn (counting this).',
      'Wart 1 monetę za każdy rodzaj zagranych w tej turze Skarbów (licząc ten).',
    ),
    types: ['treasure', 'victory'],
    cost: 5,
    vp: 1,
    *play(g, p) {
      g.turn.coins += new Set(p.play.filter(isTreasure)).size;
    },
    onTreasureWhileInPlay(g, _p, played, before) {
      if (!before.includes(played)) g.turn.coins += 1;
    },
    ai: { value: 6, role: 'money' },
  },
  {
    id: 'dragonpurse',
    set: 'hoard',
    name: t("Dragon's Purse", 'Smocza Sakwa'),
    text: t(
      'Worth 1 coin for each Treasure played this turn (counting this).',
      'Warta 1 monetę za każdy Skarb zagrany w tej turze (licząc tę).',
    ),
    types: ['treasure'],
    cost: 7,
    *play(g, p) {
      g.turn.coins += p.play.filter(isTreasure).length;
    },
    onTreasureWhileInPlay(g) {
      g.turn.coins += 1;
    },
    ai: { value: 7, role: 'money' },
  },
  {
    id: 'goldsmith',
    set: 'hoard',
    name: t('Goldsmith', 'Złotnik'),
    text: t(
      'Gain a Gold. You may trash a Treasure from your hand. If it is a Penny, +1 Card; otherwise +1 {E}.',
      'Zdobądź Złoto. Możesz spalić Skarb z ręki. Jeśli to Grosz, +1 karta; jeśli inny Skarb, +1 {E}.',
    ),
    types: ['action'],
    cost: 6,
    *play(g, p) {
      g.gain(p, 'gold');
      const cop = p.hand.indexOf('copper');
      const is = yield* g.chooseFromHand(p, {
        prompt: { k: 'prompt.trashTreasure' },
        min: 0,
        max: 1,
        filter: isTreasure,
        purpose: 'trash',
        source: 'goldsmith',
        hint: { t: 'cards', is: cop >= 0 ? [cop] : [] },
      });
      const out = g.takeFromHand(p, is);
      g.trashCards(p, out);
      if (!out.length) return;
      if (out[0] === 'copper') g.draw(p, 1);
      else g.addVp(p, 1);
    },
    ai: { value: 6, role: 'gain' },
  },
  {
    id: 'wyrmlord',
    set: 'hoard',
    name: t('Wyrmlord', 'Smokowij'),
    text: t(
      'Each other player discards down to 3 cards in hand.\n\nWhile this is in play, when you buy a card, +1 {E}.',
      'Przeciwnicy odrzucają karty, aż zostaną im 3 na ręce.\n\nDopóki ta karta jest w grze, za każdą kupioną kartę +1 {E}.',
    ),
    types: ['action', 'attack'],
    cost: 6,
    plus: { coins: 2, buys: 1 },
    *play(g, p) {
      yield* g.attack(p, function* (v) {
        const n = v.hand.length - 3;
        if (n <= 0) return;
        const is = yield* g.chooseFromHand(v, {
          prompt: { k: 'prompt.discardN', p: { n } },
          min: n,
          max: n,
          purpose: 'discard',
          source: 'wyrmlord',
        });
        const out = g.takeFromHand(v, is);
        g.discardCards(v, out);
        g.revealFx(p, v, 'wyrmlord', out, out.map(() => 'discard' as const), v.id);
      });
    },
    onBuyWhileInPlay(g, p) {
      g.addVp(p, 1);
    },
    ai: { value: 8, role: 'attack' },
  },
  {
    id: 'elderdragon',
    set: 'hoard',
    name: t('Elder Dragon', 'Prastary Smok'),
    text: t(
      'Trash any number of cards from your hand. Gain a card costing exactly as much as the trashed cards cost in total.',
      'Spal dowolną liczbę kart z ręki. Zdobądź kartę kosztującą dokładnie tyle, ile kosztowały razem spalone karty.',
    ),
    types: ['action'],
    cost: 7,
    *play(g, p) {
      const is = yield* g.chooseFromHand(p, {
        prompt: { k: 'prompt.trashAny' },
        min: 0,
        max: p.hand.length,
        purpose: 'trash',
        source: 'elderdragon',
      });
      // bez spalonych kart nic się nie zdobywa
      if (!is.length) return;
      const out = g.takeFromHand(p, is);
      g.trashCards(p, out);
      const sum = out.reduce((s, id) => s + card(id).cost, 0);
      const pot = out.reduce((s, id) => s + potionCost(card(id)), 0);
      const pile = yield* g.choosePile(p, {
        prompt: { k: 'prompt.gainExactly', p: { n: sum } },
        maxCost: sum,
        maxPotion: pot,
        filter: (id) => card(id).cost === sum && potionCost(card(id)) === pot,
        source: 'elderdragon',
      });
      if (pile) g.gain(p, pile);
    },
    ai: { value: 6, role: 'trash' },
  },
];
