// Pokój gry online. Dane w bazie (rooms/<id>):
//   cfg    – JSON (tekst) z ustawieniami gry: ziarno, Królestwo, miejsca (człowiek / bot); zapisywany raz
//   seats  – {<nr miejsca>: {name, cid}} – zajęte miejsca ludzi (zapis tylko w puste miejsce; imię można
//            zmienić w poczekalni, przed startem)
//   start  – czas rozpoczęcia (zapis raz, przez gospodarza)
//   moves  – {<nr>: JSON odpowiedzi} – lista odpowiedzi na decyzje; zapis tylko w puste miejsce,
//            więc dwa urządzenia nie nadpiszą sobie ruchów
//   ping   – {<nr miejsca>: czas} – kiedy gracz ostatnio miał otwartą grę
//   at     – czas założenia
//   act    – ostatnia aktywność (gracz z otwartym pokojem zapisuje co 30 s)
//   prep   – gospodarz ustawia rewanż (czas; 0 = zrezygnował) – pozostali widzą „Czekaj…”
//   end    – nr miejsca gracza, który poddał grę (zapis raz, po starcie) – gra kończy się u wszystkich,
//            potem nie można już dopisywać ruchów
//   next   – id pokoju z rewanżem (zapis raz, po starcie) – stary link prowadzi do nowej gry
// Kasowanie (robią to urządzenia graczy, reguły bazy pilnują czasu): ROOM_TTL_DAYS dni od ostatniej
// aktywności, a pokój zastąpiony rewanżem albo z poddaną grą (end) już po OLD_TTL_DAYS dniach.
// Stan gry = cfg + seats + moves; każde urządzenie odtwarza go silnikiem (Game.replay).
// Odpowiedzi trzymamy jako tekst JSON, bo Firebase gubi puste tablice (np. {t:'cards', is: []}).
import { Game } from '../engine/game';
import type { Answer, BotLevel, GameSetup } from '../engine/types';
import type { LinkState, Transport } from './transport';
import { TransportError } from './transport';

/** Format pokoju – zmiana wymaga podbicia. */
export const ROOM_V = 1;
const ID_LEN = 20;
/** Po tylu dniach od założenia pokój jest usuwany (reguły bazy: firebase/database.rules.json). */
export const ROOM_TTL_DAYS = 14;
export const ROOM_TTL_MS = ROOM_TTL_DAYS * 24 * 3600 * 1000;
/** Pokój, z którego zrobiono rewanż (zostaje tylko jako przekierowanie starego linku). */
export const OLD_TTL_DAYS = 2;
export const OLD_TTL_MS = OLD_TTL_DAYS * 24 * 3600 * 1000;
/** „Gospodarz ustawia rewanż” – po tylu ms bez rewanżu przestajemy czekać (gospodarz zamknął aplikację). */
export const PREP_MS = 30 * 60 * 1000;
/** Zapas na różnicę zegarów urządzenia i bazy. */
const SLACK_MS = 3600 * 1000;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

export type Slot = { k: 'h' } | { k: 'b'; level: BotLevel };

export interface RoomCfg {
  v: number;
  /** Wersja działania kart (CARDS_REV) – wszyscy muszą mieć tę samą wersję gry. */
  rev: number;
  seed: number;
  kingdom: string[];
  extras: string[];
  /** Miejsca przy stole; 0 = gospodarz (człowiek). */
  slots: Slot[];
}

export interface Seat {
  name: string;
  cid: string;
}

export interface RoomState {
  cfg: RoomCfg | null;
  seats: Record<number, Seat>;
  start: number | null;
  moves: Answer[];
  ping: Record<number, number>;
  /** Pokój z rewanżem (jeśli gospodarz go założył). */
  next: string | null;
  /** Kto poddał grę (nr miejsca) – null = gra trwa. */
  end: number | null;
  /** Gospodarz ustawia rewanż (czas rozpoczęcia; null/0 = nie). */
  prep: number | null;
}

export function randomId(len = ID_LEN): string {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

export const validRoomId = (id: string) => /^[A-Za-z0-9]{20,40}$/.test(id);

// ---------- link do pokoju ----------

export const validCid = (cid: string) => /^[A-Za-z0-9]{8,40}$/.test(cid);

/**
 * Link do pokoju: adres gry + #room=<id>. Z `cid` – osobisty link gracza (`&me=<cid>`): kto go otworzy,
 * gra na miejscu tego gracza (przeniesienie gry na inne urządzenie; miejsce w bazie należy do `cid`).
 */
export function roomLink(base: string, id: string, cid?: string): string {
  return `${base.replace(/#.*$/, '')}#room=${id}${cid ? `&me=${cid}` : ''}`;
}

/** Odczytuje id pokoju (i identyfikator gracza z osobistego linku) z linku, fragmentu „#room=…” albo samego identyfikatora. */
export function parseRoomRef(text: string): { id: string; me?: string } | null {
  const s = text.trim();
  if (validRoomId(s)) return { id: s };
  const hash = s.includes('#') ? s.slice(s.indexOf('#') + 1) : s;
  const params = new URLSearchParams(hash);
  const id = params.get('room');
  if (!id || !validRoomId(id)) return null;
  const me = params.get('me');
  return me && validCid(me) ? { id, me } : { id };
}

// ---------- odczyt danych pokoju ----------

const num = (k: string) => (/^\d{1,5}$/.test(k) ? Number(k) : -1);

function entries(v: unknown): [number, unknown][] {
  if (Array.isArray(v)) return v.map((x, i) => [i, x] as [number, unknown]).filter(([, x]) => x != null);
  if (v && typeof v === 'object') return Object.entries(v).map(([k, x]) => [num(k), x] as [number, unknown]).filter(([i]) => i >= 0);
  return [];
}

export function parseRoom(raw: unknown): RoomState {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  let cfg: RoomCfg | null = null;
  try {
    if (typeof r.cfg === 'string') cfg = JSON.parse(r.cfg) as RoomCfg;
  } catch {
    cfg = null;
  }
  const seats: Record<number, Seat> = {};
  for (const [i, s] of entries(r.seats)) {
    const seat = s as Partial<Seat>;
    if (typeof seat?.name === 'string' && typeof seat.cid === 'string') seats[i] = { name: seat.name, cid: seat.cid };
  }
  const byIndex = new Map(entries(r.moves));
  const moves: Answer[] = [];
  for (let i = 0; byIndex.has(i); i++) {
    const m = byIndex.get(i);
    try {
      moves.push(JSON.parse(m as string) as Answer);
    } catch {
      break;
    }
  }
  const ping: Record<number, number> = {};
  for (const [i, t] of entries(r.ping)) if (typeof t === 'number') ping[i] = t;
  const next = typeof r.next === 'string' && validRoomId(r.next) ? r.next : null;
  const prep = typeof r.prep === 'number' && r.prep > 0 ? r.prep : null;
  const end = typeof r.end === 'number' && Number.isInteger(r.end) && r.end >= 0 && r.end <= 9 ? r.end : null;
  return { cfg, seats, start: typeof r.start === 'number' ? r.start : null, moves, ping, next, prep, end };
}

/** Ustawienia gry dla silnika: ludzie z nazwami z zajętych miejsc, boty z nazwami z listy. */
export function setupOf(state: RoomState, botNames: string[], fallbackName: (i: number) => string): GameSetup | null {
  const cfg = state.cfg;
  if (!cfg) return null;
  let b = 0;
  return {
    seed: cfg.seed,
    kingdom: cfg.kingdom,
    extras: cfg.extras ?? [],
    players: cfg.slots.map((s, i) =>
      s.k === 'b' ? { name: botNames[b++ % botNames.length], bot: s.level } : { name: state.seats[i]?.name || fallbackName(i), bot: null },
    ),
  };
}

export const humanSlots = (cfg: RoomCfg) => cfg.slots.map((s, i) => (s.k === 'h' ? i : -1)).filter((i) => i >= 0);
export const allSeated = (st: RoomState) => !!st.cfg && humanSlots(st.cfg).every((i) => st.seats[i]);
export const seatOf = (st: RoomState, cid: string) => {
  const e = Object.entries(st.seats).find(([, s]) => s.cid === cid);
  return e ? Number(e[0]) : null;
};

/**
 * Na kogo czeka gra w pokoju (nr miejsca) – ten gracz musi wejść do gry. Ruch bota = gospodarz (miejsce 0),
 * bo boty liczy jego urządzenie. null = gra nie trwa (poczekalnia, koniec, poddana, rewanż) albo karty pokoju
 * działają już inaczej (`sameCards` – stary pokój z kartami, których działanie się nie zmieniło, liczy się dalej).
 */
export function waitingSeat(st: RoomState, sameCards: (cfg: RoomCfg) => boolean): number | null {
  const cfg = st.cfg;
  if (!cfg || cfg.v !== ROOM_V || !sameCards(cfg) || st.start == null || st.end != null || st.next) return null;
  const setup = setupOf(st, ['Bot'], (i) => `P${i + 1}`);
  if (!setup) return null;
  try {
    const d = Game.replay(setup, st.moves).pending;
    if (!d) return null;
    return setup.players[d.player]?.bot ? 0 : d.player;
  } catch {
    return null;
  }
}

/** Odczytuje raz pokój i zwraca waitingSeat (null też przy błędzie sieci). */
export async function fetchWaitingSeat(t: Transport, id: string, sameCards: (cfg: RoomCfg) => boolean): Promise<number | null> {
  try {
    return waitingSeat(parseRoom(await t.get(`rooms/${id}`)), sameCards);
  } catch {
    return null;
  }
}

// ---------- zakładanie i dołączanie ----------

/**
 * Zakłada pokój (gospodarz zajmuje miejsce 0). Zwraca id pokoju.
 * Rewanż: `seats` – gracze z poprzedniej gry od razu na swoich miejscach, `start` – gra rusza bez poczekalni.
 */
export async function createRoom(t: Transport, cfg: RoomCfg, host: Seat, extra: { seats?: Record<number, Seat>; start?: boolean } = {}): Promise<string> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const id = randomId();
    const now = Date.now();
    const room: Record<string, unknown> = { cfg: JSON.stringify(cfg), seats: { ...extra.seats, 0: host }, at: now, act: now };
    if (extra.start) room.start = now;
    const ok = await t.create(`rooms/${id}`, room);
    if (ok) return id;
  }
  throw new TransportError('Nie udało się założyć pokoju (reguły bazy?)', 'other');
}

/**
 * Sprawdza, czy reguły bazy chronią zapisane dane: próbuje nadpisać zajęte miejsce gospodarza
 * (tą samą wartością). Jeśli się uda – reguły nie są ustawione (baza w „trybie testowym”).
 */
export async function rulesMissing(t: Transport, id: string, host: Seat): Promise<boolean> {
  try {
    return await t.create(`rooms/${id}/seats/0`, host);
  } catch {
    return false;
  }
}

// ---------- połączenie z pokojem ----------

export class RoomConn {
  state: RoomState = { cfg: null, seats: {}, start: null, moves: [], ping: {}, next: null, prep: null, end: null };
  link: LinkState = 'offline';
  /** Ile razy przyszły dane (0 = jeszcze nic). */
  loaded = 0;
  /** Zapis ruchu odrzucony (miejsce zajęte) – urządzenie powinno wczytać grę z bazy. */
  conflicts = 0;
  private subs = new Set<() => void>();
  private stop: (() => void) | null = null;
  private outbox: [number, Answer][] = [];
  private next = 0;
  private sending = false;
  private retry = 0;
  private pingTimer: ReturnType<typeof setInterval> | undefined;

  constructor(
    readonly t: Transport,
    readonly id: string,
  ) {}

  open(): this {
    this.stop = this.t.listen(
      `rooms/${this.id}`,
      (raw) => {
        this.state = parseRoom(raw);
        this.loaded++;
        this.emit();
        this.pump();
      },
      (s) => {
        if (s !== this.link) {
          this.link = s;
          this.emit();
        }
      },
    );
    return this;
  }

  close(): void {
    this.stop?.();
    this.stop = null;
    clearInterval(this.pingTimer);
    this.subs.clear();
  }

  on(fn: () => void): () => void {
    this.subs.add(fn);
    return () => this.subs.delete(fn);
  }

  private emit() {
    this.subs.forEach((f) => f());
  }

  /** Dołącza do pierwszego wolnego miejsca człowieka. Zwraca nr miejsca albo null (brak miejsc). */
  /** `name` może zależeć od miejsca (np. „Gracz 2”, gdy ktoś nie wpisał imienia). */
  async join(name: string | ((seat: number) => string), cid: string): Promise<number | null> {
    const cfg = this.state.cfg;
    if (!cfg) return null;
    const mine = seatOf(this.state, cid);
    if (mine !== null) return mine;
    for (const i of humanSlots(cfg)) {
      if (this.state.seats[i]) continue;
      const n = typeof name === 'function' ? name(i) : name;
      if (await this.t.create(`rooms/${this.id}/seats/${i}`, { name: n, cid })) return i;
    }
    return null;
  }

  /** Zmiana imienia na zajętym miejscu – tylko w poczekalni (przed startem; reguły bazy pilnują tego samego). */
  async rename(seat: number, name: string): Promise<boolean> {
    if (this.state.start || !this.state.seats[seat]) return false;
    try {
      await this.t.set(`rooms/${this.id}/seats/${seat}/name`, name.slice(0, 20));
      return true;
    } catch {
      return false;
    }
  }

  /** „Koniec gry – poddaję się”: zapis raz, po starcie; gra kończy się u wszystkich. */
  async resign(seat: number): Promise<boolean> {
    if (!this.state.start || this.state.end !== null) return false;
    return this.t.create(`rooms/${this.id}/end`, seat);
  }

  async begin(): Promise<boolean> {
    return this.t.create(`rooms/${this.id}/start`, Date.now());
  }

  /** Rewanż: gospodarz zaczyna (true) albo przestaje (false) ustawiać nową grę. */
  async setPrep(on: boolean): Promise<void> {
    await this.t.set(`rooms/${this.id}/prep`, on ? Date.now() : 0).catch(() => undefined);
  }

  /** Rewanż gotowy: stary pokój wskazuje nowy (zapis raz). */
  async setNext(id: string): Promise<boolean> {
    return this.t.create(`rooms/${this.id}/next`, id);
  }

  /** Czy gospodarz właśnie ustawia rewanż (i nie zostawił tego dawno temu). */
  preparing(now = Date.now()): boolean {
    return !this.state.next && !!this.state.prep && now - this.state.prep < PREP_MS;
  }

  /** Co 30 s zapisuje „jestem” dla danego miejsca i aktywność pokoju (tylko gdy aplikacja jest widoczna). */
  startPing(seat: number): void {
    const beat = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      const now = Date.now();
      this.t.set(`rooms/${this.id}/ping/${seat}`, now).catch(() => undefined);
      this.t.set(`rooms/${this.id}/act`, now).catch(() => undefined);
      touchRoom(this.id, now);
    };
    beat();
    clearInterval(this.pingTimer);
    this.pingTimer = setInterval(beat, 30000);
  }

  /**
   * Wysyła odpowiedzi, których baza jeszcze nie ma (wszystkie odpowiedzi lokalnej gry; te, które już są
   * w bazie, są pomijane). Zapis po kolei, każdy tylko w puste miejsce.
   */
  push(all: Answer[]): void {
    if (this.state.end !== null) return; // gra poddana – ruchów już nie dopisujemy
    this.next = Math.max(this.next, this.state.moves.length);
    for (; this.next < all.length; this.next++) this.outbox.push([this.next, all[this.next]]);
    this.pump();
  }

  /** Czy są ruchy czekające na wysłanie. */
  get unsent(): number {
    return this.outbox.length;
  }

  private async pump(): Promise<void> {
    if (this.sending) return;
    this.sending = true;
    try {
      while (this.outbox.length) {
        const [i, a] = this.outbox[0];
        const have = this.state.moves[i];
        if (have) {
          if (JSON.stringify(have) !== JSON.stringify(a)) return this.conflict();
          this.outbox.shift();
          continue;
        }
        let ok: boolean;
        try {
          ok = await this.t.create(`rooms/${this.id}/moves/${i}`, JSON.stringify(a));
        } catch {
          // sieć: spróbuj ponownie za chwilę (coraz rzadziej)
          this.retry = Math.min(this.retry + 1, 6);
          this.link = 'offline';
          this.emit();
          setTimeout(() => this.pump(), 1000 * this.retry);
          return;
        }
        this.retry = 0;
        if (!ok) return this.conflict();
        this.outbox.shift();
        if (!this.outbox.length) this.emit();
      }
    } finally {
      this.sending = false;
    }
  }

  private conflict() {
    this.outbox = [];
    this.next = 0;
    this.conflicts++;
    this.emit();
  }
}

// ---------- moje pokoje (na tym urządzeniu) ----------

export interface MyRoom {
  id: string;
  cid: string;
  /** Moje miejsce (po dołączeniu). */
  seat: number | null;
  host: boolean;
  /** Kiedy pokój trafił na listę (dla rewanżu: kiedy powstał). */
  at: number;
  /** Ostatnio widziana aktywność w pokoju (moja). */
  act?: number;
  /** Nazwy graczy (do listy na ekranie startowym). */
  names?: string[];
  /** Gra poddana (pole end w bazie) – pokój znika już po OLD_TTL_DAYS dniach bez aktywności. */
  over?: boolean;
  /** Przyszedłem tu z rewanżu jako gracz poprzedniej gry (bez miejsca = gospodarz mnie nie wziął). */
  fromRematch?: boolean;
  /** Wcześniejsze pokoje tej samej grupy (rewanże) – do usunięcia razem z tym. */
  old?: string[];
}

const ROOMS_KEY = 'crownforge-rooms';

export function loadRooms(): MyRoom[] {
  try {
    const v = JSON.parse(localStorage.getItem(ROOMS_KEY) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function saveRoom(r: MyRoom): void {
  const list = [r, ...loadRooms().filter((x) => x.id !== r.id)].slice(0, 8);
  try {
    localStorage.setItem(ROOMS_KEY, JSON.stringify(list));
  } catch {
    /* trudno */
  }
}

/** Zapamiętuje aktywność w pokoju z listy. */
export function touchRoom(id: string, now = Date.now()): void {
  const list = loadRooms();
  const r = list.find((x) => x.id === id);
  if (!r) return;
  r.act = now;
  try {
    localStorage.setItem(ROOMS_KEY, JSON.stringify(list));
  } catch {
    /* trudno */
  }
}

export function forgetRoom(id: string): void {
  try {
    localStorage.setItem(ROOMS_KEY, JSON.stringify(loadRooms().filter((x) => x.id !== id)));
  } catch {
    /* trudno */
  }
}

/** Pokoje z listy bez aktywności tak długo, że baza pozwala je usunąć (gra poddana – krócej). */
export function expiredRooms(list: MyRoom[], now = Date.now()): MyRoom[] {
  return list.filter((r) => now - (r.act ?? r.at) > (r.over ? OLD_TTL_MS : ROOM_TTL_MS) + SLACK_MS);
}

/** Zaznacza na liście „moich pokoi”, że gra w pokoju została poddana. */
export function markRoomOver(id: string): void {
  const r = loadRooms().find((x) => x.id === id);
  if (r && !r.over) saveRoomInPlace({ ...r, over: true });
}

/**
 * Sprząta stare pokoje z tego urządzenia (przy starcie aplikacji):
 * - pokoje zastąpione rewanżem – po OLD_TTL_DAYS dniach od rewanżu,
 * - pokoje bez aktywności przez ROOM_TTL_DAYS dni (z poddaną grą: OLD_TTL_DAYS) – z bazy i z listy.
 * Ostatnie słowo ma baza: odmowa (ktoś grał później) = pokój zostaje. Błąd sieci – następnym razem.
 * Zwraca liczbę pokoi zdjętych z listy.
 */
export async function cleanupRooms(t: Transport, now = Date.now()): Promise<number> {
  let n = 0;
  for (const r of loadRooms()) {
    try {
      if (r.old?.length && now - r.at > OLD_TTL_MS + SLACK_MS) {
        const left: string[] = [];
        for (const id of r.old) if (!(await t.remove(`rooms/${id}`))) left.push(id);
        r.old = left;
        saveRoomInPlace(r);
      }
      if (expiredRooms([r], now).length && (await t.remove(`rooms/${r.id}`))) {
        for (const id of r.old ?? []) await t.remove(`rooms/${id}`);
        forgetRoom(r.id);
        n++;
      }
    } catch {
      /* następnym razem */
    }
  }
  return n;
}

/** Zapisuje zmieniony wpis bez przesuwania go na początek listy. */
function saveRoomInPlace(r: MyRoom): void {
  try {
    localStorage.setItem(ROOMS_KEY, JSON.stringify(loadRooms().map((x) => (x.id === r.id ? r : x))));
  } catch {
    /* trudno */
  }
}
