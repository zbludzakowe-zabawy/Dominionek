import { describe, expect, it } from 'vitest';
import { Game } from './game';
import type { Answer, GameSetup, Step } from './types';

const KINGDOM = ['wyrmling', 'gemcutter', 'grotto', 'mint', 'hoardkey', 'goldsmith', 'wyrmlord', 'elderdragon', 'tribute', 'clerk'];

function setup(seed = 1, n = 2): GameSetup {
  return { seed, kingdom: KINGDOM, players: Array.from({ length: n }, (_, i) => ({ name: `P${i}`, bot: null })) };
}

function run(step: Step, answers: Answer[]) {
  const asked = [];
  let r = step.next(undefined as unknown as Answer);
  while (!r.done) {
    asked.push(r.value);
    const a = answers.shift();
    if (!a) throw new Error('Brak odpowiedzi na ' + JSON.stringify(r.value));
    r = step.next(a);
  }
  return asked;
}

describe('Skarbiec Smoka – szmaragdy i nowe efekty', () => {
  it('Smocza Grota: +2 monety i +1 szmaragd liczony do punktów', () => {
    const g = new Game(setup());
    const p = g.players[g.turn.player];
    const vp = g.scoreOf(p).vp;
    run(g.resolve(p, 'grotto'), []);
    expect(g.turn.coins).toBe(2);
    expect(p.vpTokens).toBe(1);
    expect(g.scoreOf(p).vp).toBe(vp + 1);
  });

  it('Szlifierz: szmaragdy za połowę kosztu spalonej karty', () => {
    const g = new Game(setup());
    const p = g.players[g.turn.player];
    p.hand = ['copper', 'gold'];
    run(g.resolve(p, 'gemcutter'), [{ t: 'cards', is: [1] }]);
    expect(g.trash).toEqual(['gold']);
    expect(p.vpTokens).toBe(1 + 3);
    expect(g.turn.coins).toBe(1);
  });

  it('Złotnik: za spalony Grosz +1 karta, za inny Skarb szmaragd', () => {
    const g = new Game(setup());
    const p = g.players[g.turn.player];
    p.hand = ['copper', 'silver'];
    run(g.resolve(p, 'goldsmith'), [{ t: 'cards', is: [0] }]);
    expect(p.vpTokens).toBe(0);
    expect(p.hand.length).toBe(2);
    p.hand = ['silver'];
    run(g.resolve(p, 'goldsmith'), [{ t: 'cards', is: [0] }]);
    expect(p.vpTokens).toBe(1);
  });

  it('Kantor: pali dowolne Skarby, monety = wartość + liczba kart', () => {
    const g = new Game(setup());
    const p = g.players[g.turn.player];
    p.hand = ['copper', 'gold', 'homestead', 'silver'];
    const is = p.hand.flatMap((id, i) => (id === 'homestead' ? [] : [i]));
    run(g.resolve(p, 'moneychanger'), [{ t: 'cards', is }]);
    expect(g.turn.coins).toBe(1 + 3 + 2 + 3);
    expect(p.hand).toEqual(['homestead']);
  });

  it('Klucz do Skarbca jest wart 1 PZ', () => {
    const g = new Game(setup());
    const p = g.players[0];
    const vp = g.scoreOf(p).vp;
    p.discard.push('hoardkey');
    expect(g.scoreOf(p).vp).toBe(vp + 1);
  });

  it('Prastary Smok: karta kosztująca dokładnie tyle, co spalone', () => {
    const g = new Game(setup());
    const p = g.players[g.turn.player];
    p.hand = ['silver', 'homestead'];
    const asked = run(g.resolve(p, 'elderdragon'), [{ t: 'cards', is: [0, 1] }, { t: 'pile', pile: 'mint' }]);
    const pile = asked[1];
    expect(pile.kind).toBe('pile');
    if (pile.kind === 'pile') expect(pile.allowed.every((id) => ['mint', 'hoardkey', 'manor', 'wyrmling'].includes(id))).toBe(true);
    expect(p.discard).toContain('mint');
  });

  it('Smoczątko: z Urokiem na ręce można go odrzucić, bez Uroku – Grosz i Urok', () => {
    const g = new Game(setup());
    const p = g.players[g.turn.player];
    const v = g.players[1 - p.id];
    v.hand = ['hex', 'copper'];
    run(g.resolve(p, 'wyrmling'), [{ t: 'yes', v: true }]);
    expect(v.hand).toEqual(['copper']);
    expect(v.discard).toEqual(['hex']);
    run(g.resolve(p, 'wyrmling'), []);
    expect([...v.discard].sort()).toEqual(['copper', 'hex', 'hex']);
  });

  it('Mennica przy kupnie pali zagrane Skarby; Smokowij daje szmaragd za każdy zakup', () => {
    const g = new Game(setup());
    const p = g.players[g.turn.player];
    p.hand = ['wyrmlord', 'gold', 'gold', 'silver'];
    // akcja: Smokowij (ofiara ma 5 kart → odrzuca 2)
    g.submit({ t: 'play', i: p.hand.indexOf('wyrmlord') });
    while (g.pending?.kind === 'cards') g.submit({ t: 'cards', is: [0, 1] });
    if (g.pending?.kind === 'action') g.submit({ t: 'end' });
    g.submit({ t: 'playAll' });
    expect(g.turn.coins).toBe(2 + 3 + 3 + 2);
    g.submit({ t: 'buy', pile: 'mint' });
    expect(p.play).toEqual(['wyrmlord']);
    expect(g.trash.sort()).toEqual(['gold', 'gold', 'silver']);
    expect(p.vpTokens).toBe(1);
    g.submit({ t: 'buy', pile: 'copper' });
    expect(p.vpTokens).toBe(2);
  });
});
