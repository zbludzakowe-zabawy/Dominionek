// Planowanie trudnego bota: na starcie gry rozgrywa w pamięci szybkie partie
// próbne różnych planów zakupów przeciwko średniemu botowi i wybiera najlepszy.
import { isType, potionCost } from './card';
import { card } from './cards';
import { decide, type Plan } from './bot';
import { Game } from './game';
import { Rng } from './rng';

const isTerminal = (id: string) => isType(card(id), 'action') && !((card(id).plus?.actions ?? 0) > 0);

function candidates(kingdom: string[], withEngines = true): Plan[] {
  const acts = kingdom.filter((id) => isType(card(id), 'action') || isType(card(id), 'treasure'));
  const out: Plan[] = [{ want: [] }];
  for (const id of acts) {
    // karty z Eliksirem w koszcie wymagają najpierw Eliksiru
    const pre: [string, number][] = potionCost(card(id)) > 0 ? [['elixir', 1]] : [];
    out.push({ want: [...pre, [id, 1]] });
    out.push({ want: [...pre, [id, isTerminal(id) ? 2 : 4]] });
  }
  return withEngines ? [...out, ...engines(kingdom)] : out;
}

/** Plany silnika: każda wioska z każdą kartą dobierania (z najtańszą kartą palenia, jeśli jest). */
function engines(kingdom: string[]): Plan[] {
  const ok = (id: string) => potionCost(card(id)) === 0;
  const villages = kingdom.filter((id) => ok(id) && (card(id).plus?.actions ?? 0) >= 2);
  const draws = kingdom.filter((id) => ok(id) && isTerminal(id) && ((card(id).plus?.cards ?? 0) >= 2 || card(id).ai.role === 'draw'));
  const trash = kingdom.filter((id) => ok(id) && card(id).ai.role === 'trash').sort((a, b) => card(a).cost - card(b).cost)[0];
  const out: Plan[] = [];
  for (const village of villages)
    for (const draw of draws) {
      out.push({ want: [], engine: trash ? { village, draw, trash } : { village, draw } });
    }
  return out;
}

function combos(best: Plan[], kingdom: string[]): Plan[] {
  const out: Plan[] = [];
  // silnik: inne proporcje dobierania i pieniędzy
  for (const p of best) if (p.engine) for (const cover of [0.4, 0.9]) out.push({ want: [], engine: { ...p.engine, cover } });
  const singles = best
    .map((p) => p.want.filter(([id]) => id !== 'elixir'))
    .filter((w) => w.length === 1)
    .map((w) => w[0]);
  for (let i = 0; i < singles.length; i++) {
    for (let j = 0; j < singles.length; j++) {
      const [a, na] = singles[i];
      const [b, nb] = singles[j];
      if (a === b) continue;
      const pre: [string, number][] = potionCost(card(a)) > 0 || potionCost(card(b)) > 0 ? [['elixir', 1]] : [];
      if (isTerminal(a) && isTerminal(b)) {
        if (i < j) out.push({ want: [...pre, [a, 1], [b, 1]] });
        continue;
      }
      out.push({ want: [...pre, [a, na], [b, nb]] });
    }
  }
  // wioska + karta dobierania
  const villages = kingdom.filter((id) => (card(id).plus?.actions ?? 0) >= 2);
  const draws = kingdom.filter((id) => isTerminal(id) && (card(id).plus?.cards ?? 0) >= 2 || card(id).ai.role === 'draw');
  for (const v of villages)
    for (const d of draws) {
      const pre: [string, number][] = potionCost(card(v)) > 0 || potionCost(card(d)) > 0 ? [['elixir', 1]] : [];
      out.push({ want: [...pre, [d, 2], [v, 2], [d, 3], [v, 3]] });
    }
  return out;
}

function evaluate(kingdom: string[], plan: Plan, games: number, rng: Rng, extras?: string[]): number {
  let score = 0;
  for (let k = 0; k < games; k++) {
    const seed = rng.int(2 ** 31);
    const me = k % 2;
    const g = new Game({
      seed,
      kingdom,
      extras,
      players: [0, 1].map((i) => ({ name: `S${i}`, bot: i === me ? 'hard' : 'medium' })),
    });
    let steps = 0;
    while (g.pending && steps++ < 6000) {
      const d = g.pending;
      const mine = d.player === me;
      g.submit(decide(g, d, mine ? 'hard' : 'medium', () => rng.next(), mine ? plan : undefined));
    }
    const s = g.scores();
    const a = s.find((x) => x.player === me)!;
    const b = s.find((x) => x.player !== me)!;
    // wygrana + premia za różnicę punktów (rozstrzyga remisy w ocenie)
    score += (a.rank < b.rank ? 1 : a.rank === b.rank ? 0.5 : 0) + (a.vp - b.vp) / 200;
  }
  return score / games;
}

/** Plan z tekstu (symulacje): "" = pieniądze, "a:1+b:2" = karty, "E:wioska/dobieranie/palenie/pokrycie" = silnik (palenie i pokrycie opcjonalne). */
export function parsePlan(s: string): Plan {
  if (s.startsWith('E:')) {
    const [village, draw, trash, cover] = s.slice(2).split('/');
    return { want: [], engine: { village, draw, ...(trash ? { trash } : {}), ...(cover ? { cover: Number(cover) } : {}) } };
  }
  return { want: s ? s.split('+').map((x) => [x.split(':')[0], Number(x.split(':')[1] ?? 1)] as [string, number]) : [] };
}

const cache = new Map<string, Plan>();

/**
 * Najlepszy plan dla danego Królestwa. Deterministyczny dla tego samego ziarna.
 * `withEngines` – sprawdzaj też plany silnika (eksperyment: na razie nie wygrywają z planami pieniężnymi,
 * a wydłużają planowanie, więc w grze wyłączone; patrz docs/symulacje.md).
 */
export function makePlan(kingdom: string[], seed: number, extras?: string[], withEngines = false): Plan {
  const key = `${seed}:${[...kingdom].sort().join(',')}:${(extras ?? []).join(',')}:${withEngines}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const rng = new Rng(seed ^ 0x51ed27);
  const first = candidates(kingdom, withEngines)
    .map((plan) => ({ plan, v: evaluate(kingdom, plan, 8, rng, extras) }))
    .sort((a, b) => b.v - a.v);
  const top = first.slice(0, 4).map((x) => x.plan);
  const second = [...top, ...combos(top, kingdom)]
    .map((plan) => ({ plan, v: evaluate(kingdom, plan, 16, rng, extras) }))
    .sort((a, b) => b.v - a.v);
  const finalists = second.slice(0, 3).map((x) => x.plan);
  const best = finalists
    .map((plan) => ({ plan, v: evaluate(kingdom, plan, 30, rng, extras) }))
    .sort((a, b) => b.v - a.v)[0].plan;
  cache.set(key, best);
  return best;
}
