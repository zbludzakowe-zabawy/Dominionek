// Symulacje balansu kart (partie botów). Uruchamianie:
//   node_modules/.bin/vite-node scripts/balance.ts -- bm <pakiet> [gier=2000] [luz=0]
//   node_modules/.bin/vite-node scripts/balance.ts -- vs <planA> <planB> [gier=1500]
//   node_modules/.bin/vite-node scripts/balance.ts -- pick <pakiet> [królestw=80] [ziarno=1]
//   node_modules/.bin/vite-node scripts/balance.ts -- planner [pakiety=keep,hoard,tower,court] [królestw=60] [gier=10]
// Plan: "" = same pieniądze, "forgemaster:1+inn:2" = karty i liczba egzemplarzy,
// "E:inn/forgemaster/hedgewitch" = silnik (wioska/dobieranie/palenie, palenie opcjonalne).
// Opis metody i dobre praktyki: docs/symulacje.md.
import { Game } from '../src/engine/game';
import { decide, type Plan } from '../src/engine/bot';
import { makePlan, parsePlan } from '../src/engine/plan';
import { Rng } from '../src/engine/rng';
import { card, kingdomCards } from '../src/engine/cards';
import { isType } from '../src/engine/card';
import type { SetId } from '../src/engine/card';

const args = process.argv.slice(2).filter((a) => a !== '--');

const planCards = (p: Plan) => [...p.want.map(([id]) => id), ...(p.engine ? [p.engine.village, p.engine.draw, p.engine.trash] : [])].filter(Boolean) as string[];

/**
 * Jedna partia trudnych botów z podanymi planami. `slack` (gdy podany) zmienia zakupy kart z planu `want`:
 * karta X tylko przy monetach od kosztu X do kosztu + slack (poniżej 6), w innym razie zwykłe pieniądze –
 * test „czy X jest lepsza od Srebra/Złota za tę cenę”, bez kupowania taniej karty zamiast Złota.
 */
function play(kingdom: string[], plans: Plan[], seed: number, slack?: number) {
  const rng = new Rng(seed);
  const g = new Game({ seed, kingdom, players: plans.map((_, i) => ({ name: 'P' + i, bot: 'hard' as const })) });
  let steps = 0;
  while (g.pending && steps++ < 10000) {
    const d = g.pending;
    const plan = plans[d.player];
    if (slack !== undefined && plan.want.length && d.kind === 'buy' && !d.treasures.length) {
      const all = g.allCards(g.players[d.player]);
      const coins = g.turn.coins;
      const pick =
        coins < 6 && g.supply.citadel > 4
          ? plan.want.find(([id, n]) => all.filter((x) => x === id).length < n && d.buyable.includes(id) && coins >= card(id).cost && coins - card(id).cost <= slack)
          : undefined;
      g.submit(pick ? { t: 'buy', pile: pick[0] } : decide(g, d, 'hard', () => rng.next(), { want: [] }));
      continue;
    }
    g.submit(decide(g, d, 'hard', () => rng.next(), plan));
  }
  return g.scores();
}

/** Odsetek wygranych planu A z planem B (remis = pół), gracze na zmianę zaczynają. */
export function match(a: Plan, b: Plan, n: number, filler: string[], slack?: number) {
  const used = [...new Set([...planCards(a), ...planCards(b)])];
  const kingdom = [...used, ...filler.filter((x) => !used.includes(x))].slice(0, 10);
  let w = 0;
  for (let k = 0; k < n; k++) {
    const swap = k % 2 === 1;
    const s = play(kingdom, swap ? [b, a] : [a, b], 1 + k * 7919, slack);
    const me = swap ? 1 : 0;
    const A = s.find((x) => x.player === me)!;
    const B = s.find((x) => x.player !== me)!;
    w += A.rank < B.rank ? 1 : A.rank === B.rank ? 0.5 : 0;
  }
  return w / n;
}

const pct = (x: number) => (x * 100).toFixed(0).padStart(4);
const mode = args[0];
const t0 = Date.now();
if (mode === 'bm') {
  const ids = kingdomCards([args[1] as SetId]);
  const n = Number(args[2] ?? 2000);
  const slack = Number(args[3] ?? 0);
  console.log(`X + pieniądze vs same pieniądze, ${n} gier, luz ${slack}; kolumny: 1, 2, 3, 4 egzemplarze X`);
  for (const id of ids) {
    if (!isType(card(id), 'action') && !isType(card(id), 'treasure')) continue;
    const res = [1, 2, 3, 4].map((k) => match({ want: [[id, k]] }, { want: [] }, n, ids, slack));
    console.log(id.padEnd(14), res.map(pct).join(''));
  }
} else if (mode === 'vs') {
  const filler = kingdomCards(['keep']);
  const r = match(parsePlan(args[1] ?? ''), parsePlan(args[2] ?? ''), Number(args[3] ?? 1500), filler);
  console.log(`${args[1] || 'BM'} vs ${args[2] || 'BM'}: ${(r * 100).toFixed(1)}%`);
} else if (mode === 'pick') {
  const ids = kingdomCards([args[1] as SetId]);
  const n = Number(args[2] ?? 80);
  const rng = new Rng(Number(args[3] ?? 1));
  const offered = new Map<string, number>();
  const picked = new Map<string, number>();
  let engines = 0;
  for (let k = 0; k < n; k++) {
    const pool = [...ids];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = rng.int(i + 1);
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const kingdom = pool.slice(0, 10);
    const plan = makePlan(kingdom, rng.int(2 ** 31), undefined, args.includes('--silnik'));
    if (plan.engine) engines++;
    for (const id of kingdom) offered.set(id, (offered.get(id) ?? 0) + 1);
    for (const id of new Set(planCards(plan))) picked.set(id, (picked.get(id) ?? 0) + 1);
  }
  console.log(`trudny bot, ${n} losowych Królestw; plan silnika w ${engines}`);
  const rows = ids.map((id) => [id, offered.get(id) ?? 0, picked.get(id) ?? 0] as const);
  rows.sort((a, b) => b[2] / (b[1] || 1) - a[2] / (a[1] || 1));
  for (const [id, o, p] of rows) console.log(id.padEnd(14), String(o).padStart(4), String(p).padStart(4), pct(p / (o || 1)) + '%');
} else if (mode === 'planner') {
  // trudny bot z planami silnika kontra trudny bot bez nich, losowe Królestwa ze wszystkich pakietów
  const sets = (args[1] ?? 'keep,hoard,tower,court').split(',') as SetId[];
  const all = kingdomCards(sets);
  const n = Number(args[2] ?? 60);
  const per = Number(args[3] ?? 10);
  const rng = new Rng(Number(args[4] ?? 1));
  let w = 0;
  let engines = 0;
  for (let k = 0; k < n; k++) {
    const pool = [...all];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = rng.int(i + 1);
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const kingdom = pool.slice(0, 10);
    const seed = rng.int(2 ** 31);
    const a = makePlan(kingdom, seed, undefined, true);
    const b = makePlan(kingdom, seed);
    if (a.engine) engines++;
    const r = a.engine ? match(a, b, per, kingdom) : 0.5;
    w += r;
    if (a.engine) console.log(kingdom.join(','), JSON.stringify(a.engine), (r * 100).toFixed(0) + '%');
  }
  console.log(`silnik wybrany w ${engines}/${n} Królestw; wynik bota z silnikami: ${((w / n) * 100).toFixed(1)}%`);
} else {
  console.log('Tryby: bm <pakiet> | vs <planA> <planB> | pick <pakiet>');
}
console.error(`czas: ${((Date.now() - t0) / 1000).toFixed(1)} s`);
