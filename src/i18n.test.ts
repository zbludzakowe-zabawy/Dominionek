import { describe, expect, it } from 'vitest';
import { CARDS, SETS } from './engine/cards';
import { ES } from './engine/cards/es';
import { LANGS } from './engine/types';
import { DICTS, tr } from './i18n';

const marks = (s: string) => [...new Set(s.match(/\{\w+\}/g))].sort().join(',');

describe('tłumaczenia', () => {
  it('każda karta ma nazwę i tekst we wszystkich językach', () => {
    for (const c of Object.values(CARDS)) {
      expect(ES[c.id], c.id).toBeTruthy();
      for (const l of LANGS) {
        expect(c.name[l], `${c.id} ${l}`).toBeTruthy();
        expect(!!c.text[l], `${c.id} ${l} – tekst`).toBe(!!c.text.en);
        expect(marks(c.text[l]), `${c.id} ${l} – znaczniki`).toBe(marks(c.text.en));
      }
    }
    expect(Object.keys(ES).filter((id) => !CARDS[id])).toEqual([]);
  });

  it('nazwy kart po hiszpańsku są różne', () => {
    const names = Object.values(CARDS).map((c) => c.name.es);
    expect(new Set(names).size).toBe(names.length);
  });

  it('pakiety mają nazwy we wszystkich językach', () => {
    for (const s of SETS) for (const l of LANGS) expect(s.name[l], `${s.id} ${l}`).toBeTruthy();
  });

  it('słowniki mają te same klucze i znaczniki', () => {
    const keys = Object.keys(DICTS.en).sort();
    for (const l of LANGS) {
      expect(Object.keys(DICTS[l]).sort(), l).toEqual(keys);
      for (const k of keys) {
        expect(marks(DICTS[l][k]), `${l} ${k}`).toBe(marks(DICTS.en[k]));
        expect(DICTS[l][k].includes('|'), `${l} ${k} – liczba mnoga`).toBe(DICTS.en[k].includes('|'));
      }
    }
  });

  it('liczba mnoga po hiszpańsku', () => {
    expect(tr('es', 'plus.cards', { n: 1 })).toBe('+1 Carta');
    expect(tr('es', 'plus.cards', { n: 3 })).toBe('+3 Cartas');
    expect(tr('es', 'log.buy', { who: 'Ana', card: '@copper' })).toBe('Ana compra Ochavo');
  });
});
