import type { Text } from '../types';

/** Tekst karty: EN i PL w definicji, ES dochodzi z `es.ts` przy rejestracji (`index.ts`). */
export const t = (en: string, pl: string): Text => ({ en, pl, es: '' });
