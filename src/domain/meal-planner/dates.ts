import type { IsoDate } from '../models';

/**
 * Dates calendaires locales au format `YYYY-MM-DD`, sans fuseau horaire : on manipule des
 * jours, jamais des instants (évite les décalages d'un jour selon l'heure d'été).
 */

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function toIsoDate(date: Date): IsoDate {
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseIsoDate(value: IsoDate): Date {
  const [year = 1970, month = 1, day = 1] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12); // midi : à l'abri des changements d'heure
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return toIsoDate(parseIsoDate(value)) === value;
}

export function addDays(value: IsoDate, days: number): IsoDate {
  const date = parseIsoDate(value);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

/** Jour de la semaine : 0 = dimanche … 6 = samedi. */
export function weekday(value: IsoDate): number {
  return parseIsoDate(value).getDay();
}

/** Lundi de la semaine contenant la date (la semaine commence le lundi — décision validée). */
export function startOfWeek(value: IsoDate): IsoDate {
  const offset = (weekday(value) + 6) % 7;
  return addDays(value, -offset);
}

/** Toutes les dates de `start` à `end` incluses (vide si `end` < `start`). */
export function datesBetween(start: IsoDate, end: IsoDate): IsoDate[] {
  const dates: IsoDate[] = [];
  for (let current = start; current <= end; current = addDays(current, 1)) dates.push(current);
  return dates;
}

/** Période par défaut des courses : du dimanche (aujourd'hui si dimanche) au samedi suivant. */
export function defaultShoppingPeriod(today: IsoDate): { start: IsoDate; end: IsoDate } {
  const start = addDays(today, (7 - weekday(today)) % 7);
  return { start, end: addDays(start, 6) };
}

const dayFormatter = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});
const longDayFormatter = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

/** « lun. 30 nov. » */
export function formatShortDay(value: IsoDate): string {
  return dayFormatter.format(parseIsoDate(value));
}

/** « lundi 30 novembre » */
export function formatLongDay(value: IsoDate): string {
  return longDayFormatter.format(parseIsoDate(value));
}

/** « du dim. 29 nov. au sam. 5 déc. » */
export function formatPeriod(start: IsoDate, end: IsoDate): string {
  return `du ${formatShortDay(start)} au ${formatShortDay(end)}`;
}
