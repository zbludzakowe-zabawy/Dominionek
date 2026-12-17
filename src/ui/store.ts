// Zapis ustawień i bieżącej gry w localStorage (wszystko w try/catch).
import type { SetId } from '../engine/card';
import type { Plan } from '../engine/bot';
import type { Answer, BotLevel, GameSetup, Lang } from '../engine/types';

export type Speed = 'slow' | 'normal' | 'fast';

export interface Settings {
  lang: Lang;
  name: string;
  speed: Speed;
  /** Automatycznie kończ turę, gdy gracz nie może już nic sensownego zrobić. */
  autoEnd: boolean;
  /** Pytaj przed końcem tury, gdy nic nie kupiono, a są co najmniej 2 monety. Brak = włączone. */
  confirmEnd?: boolean;
  /** Pasek fazy zwinięty do jednej linijki; null = automatycznie (zwinięty przy telefonie poziomo). */
  barCollapsed: boolean | null;
  /** Animacje (lot zdobytych kart, okienko z kartami z efektów). Brak = włączone. */
  anim?: boolean;
  /** Wygląd stosów Królestwa: obraz (domyślnie) albo symbole działania karty. */
  pileView: 'art' | 'symbols';
  bots: BotLevel[];
  sets: SetId[];
  mode: 'random' | 'manual';
  /** Gra online: pozostałe miejsca przy stole (człowiek albo bot danego poziomu). */
  onlineSlots: OnlineSlot[];
}

export type OnlineSlot = 'human' | BotLevel;

export const BOT_NAMES = ['Aldric', 'Brenna', 'Corvin'];

export interface SavedGame {
  /** 2: silnik pyta o koniec tury także przy 0 zakupach (starsze zapisy nie pasują). */
  v: 2;
  setup: GameSetup;
  answers: Answer[];
  plans: Record<number, Plan>;
  /**
   * Wersja działania kart, z którą zaczęto partię. Po zmianie działania kart stare partie z nimi
   * nie odtworzą się poprawnie, więc ich nie wczytujemy. 1: przegląd Skarbca, 2: przegląd Wieży, 3: Homunkulus za 2, 7: przegląd Wieży (17.12).
   */
  hoardRev?: number;
}

export const CARDS_REV = 7;
/** Karty, które zmieniły działanie w danej wersji. */
const CHANGED_IN: Record<number, string[]> = {
  1: ['clerk', 'gildedscale', 'ancientcoin', 'altar', 'map', 'hoardkey'],
  2: ['retort', 'homunculus', 'alembic', 'magnumopus'],
  3: ['homunculus'],
  4: ['weaver', 'siren', 'minstrel', 'inn', 'orchard'],
  5: ['hoardrat', 'moneychanger', 'gildedscale', 'altar', 'wyrmling', 'gemcutter', 'hoardkey', 'mint', 'goldsmith', 'elderdragon'],
  6: ['hoardkey', 'dragonpurse'],
  7: ['mortar', 'crystal', 'vapors', 'alembic', 'cauldron', 'transmute', 'herbgarden', 'homunculus', 'golem', 'magnumopus'],
};

/**
 * Czy partię zaczętą z wersją kart `rev` da się dalej grać w tej wersji aplikacji: żadna z jej kart
 * nie zmieniła od tamtej pory działania (nowsza wersja niż nasza = nie, trzeba odświeżyć aplikację).
 */
export function cardsStillValid(cards: string[], rev: number): boolean {
  if (rev > CARDS_REV) return false;
  for (let r = rev + 1; r <= CARDS_REV; r++) {
    if (cards.some((id) => CHANGED_IN[r]?.includes(id))) return false;
  }
  return true;
}

const SETTINGS_KEY = 'crownforge-settings';
const SAVE_KEY = 'crownforge-save';

const defaultLang = (): Lang => {
  try {
    const l = navigator.language?.toLowerCase() ?? '';
    return l.startsWith('pl') ? 'pl' : l.startsWith('es') ? 'es' : 'en';
  } catch {
    return 'en';
  }
};

export function loadSettings(): Settings {
  const base: Settings = { lang: defaultLang(), name: '', speed: 'normal', autoEnd: true, barCollapsed: null, pileView: 'art', bots: ['medium'], sets: ['keep'], mode: 'random', onlineSlots: ['human'] };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { ...base, ...JSON.parse(raw) };
  } catch {
    /* brak dostępu */
  }
  return base;
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* trudno */
  }
}

export function loadGame(): SavedGame | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as SavedGame;
    if (s.v !== 2) return null;
    return cardsStillValid([...s.setup.kingdom, ...(s.setup.extras ?? [])], s.hoardRev ?? 0) ? s : null;
  } catch {
    return null;
  }
}

export function saveGame(s: SavedGame | null): void {
  try {
    if (s) localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    else localStorage.removeItem(SAVE_KEY);
  } catch {
    /* trudno */
  }
}
