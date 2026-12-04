import type { CardDef, SetId } from '../card';
import type { Text } from '../types';
import { BASIC } from './basic';
import { KEEP } from './keep';
import { HOARD, HOARD_BASICS } from './hoard';
import { TOWER, TOWER_BASICS } from './tower';
import { COURT } from './court';
import { ES } from './es';

export const CARDS: Record<string, CardDef> = {};
for (const c of [...BASIC, ...HOARD_BASICS, ...TOWER_BASICS, ...KEEP, ...HOARD, ...TOWER, ...COURT]) {
  CARDS[c.id] = c;
  // hiszpański z es.ts; brak wpisu = tekst angielski (test pilnuje kompletności)
  const es = ES[c.id];
  c.name = { ...c.name, es: es?.[0] ?? c.name.en };
  c.text = { ...c.text, es: es ? (es[1] ?? '') : c.text.en };
}

export function card(id: string): CardDef {
  const c = CARDS[id];
  if (!c) throw new Error(`Nieznana karta: ${id}`);
  return c;
}

export interface SetInfo {
  id: SetId;
  name: Text;
  available: boolean;
}

export const SETS: SetInfo[] = [
  { id: 'keep', name: { en: 'The Crossroads Keep', pl: 'Twierdza na Rozstajach', es: 'La Fortaleza del Cruce' }, available: true },
  { id: 'hoard', name: { en: "Dragon's Hoard", pl: 'Skarbiec Smoka', es: 'El Tesoro del Dragón' }, available: true },
  { id: 'tower', name: { en: "Alchemist's Tower", pl: 'Wieża Alchemika', es: 'La Torre del Alquimista' }, available: true },
  { id: 'court', name: { en: 'Court Whispers', pl: 'Szepty Dworu', es: 'Susurros de la Corte' }, available: true },
];

export function kingdomCards(sets: SetId[]): string[] {
  return Object.values(CARDS)
    .filter((c) => c.set !== 'basic' && sets.includes(c.set))
    .map((c) => c.id);
}
