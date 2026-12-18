import { describe, expect, it } from 'vitest';
import { CARDS_REV, cardsStillValid } from './store';

describe('wersja kart starej partii', () => {
  it('stara partia działa dalej, jeśli jej karty nie zmieniły działania', () => {
    expect(cardsStillValid(['ward'], CARDS_REV)).toBe(true);
    // 7: przegląd Wieży Alchemika – gra online bez kart Wieży dalej się liczy (np. „Moje gry”)
    expect(cardsStillValid(['ward', 'pilgrim'], 6)).toBe(true);
    expect(cardsStillValid(['ward', 'cauldron'], 6)).toBe(false);
    // partia z nowszej wersji aplikacji – trzeba odświeżyć
    expect(cardsStillValid(['ward'], CARDS_REV + 1)).toBe(false);
  });
});
