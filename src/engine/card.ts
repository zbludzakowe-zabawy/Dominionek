import type { Ask, CardType, PlayerState, Step, Text } from './types';
import type { Game } from './game';

export type SetId = 'basic' | 'keep' | 'hoard' | 'tower' | 'court';

export type AiRole = 'village' | 'draw' | 'cantrip' | 'money' | 'attack' | 'trash' | 'gain' | 'victory' | 'other';

export interface Plus {
  cards?: number;
  actions?: number;
  buys?: number;
  coins?: number;
  potions?: number;
  /** Szmaragdy (żetony PZ, Skarbiec Smoka). */
  emeralds?: number;
}

/** Czy karta daje Szmaragdy (bonus `plus.emeralds` albo `{E}` w tekście) – wtedy UI pokazuje licznik. */
export function givesEmeralds(c: CardDef): boolean {
  return !!c.plus?.emeralds || c.text.en.includes('{E}');
}

export interface CardDef {
  id: string;
  set: SetId;
  /** Symbol pakietu w rogu karty (domyślnie wg `set`). */
  symbol?: SetId;
  name: Text;
  /** Tekst poza standardowymi bonusami (te UI rysuje z `plus`). */
  text: Text;
  types: CardType[];
  cost: number;
  /** Koszt w Eliksirach (Wieża Alchemika). */
  potionCost?: number;
  /** Wartość skarbu. */
  coins?: number;
  /** Ile Eliksirów daje skarb. */
  potions?: number;
  /** Stałe punkty zwycięstwa. */
  vp?: number;
  /** Punkty zależne od talii właściciela (wszystkie jego karty). */
  vpFn?: (cards: string[]) => number;
  plus?: Plus;
  play?: (g: Game, p: PlayerState) => Step;
  /** Na koniec tury, zanim karty z gry trafią na stos odrzuconych (raz na każdy egzemplarz w grze). */
  onCleanup?: (g: Game, p: PlayerState) => Step;
  /** Gdy gracz kupuje tę kartę (po zdobyciu jej). */
  onBuy?: (g: Game, p: PlayerState) => void;
  /** Gdy karta jest w grze, a gracz kupuje kartę (raz na każdy egzemplarz w grze). */
  onBuyWhileInPlay?: (g: Game, p: PlayerState, bought: string) => void;
  /** Gdy karta jest w grze, a gracz zagrywa później Skarb (raz na każdy egzemplarz w grze; `before` = karty w grze przed nim). */
  onTreasureWhileInPlay?: (g: Game, p: PlayerState, played: string, before: string[]) => void;
  /** Reakcja chroniąca przed atakami, gdy karta jest na ręce. */
  blocksAttacks?: boolean;
  /** Reakcja z wyborem: gdy inny gracz zagrywa Atak, a karta jest na ręce. Zwraca true = atak cię nie dotyczy. */
  onAttack?: (g: Game, v: PlayerState) => Ask<boolean>;
  /** Wskazówki dla botów. value ~ siła karty (0–10), role ~ do czego służy. */
  ai: { value: number; role: AiRole; terminal?: boolean };
}

export const isType = (c: CardDef, t: CardType) => c.types.includes(t);

export const potionCost = (c: CardDef) => c.potionCost ?? 0;
