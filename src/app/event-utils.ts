import { formatLongDate, formatShortDate, formatTime } from './date-utils';
import { CalendarEvent } from './models';

/** 'shared' = published by an admin for everyone; 'mine' = private to the signed-in person. */
export type EventKind = 'shared' | 'mine';

export const eventKind = (event: Pick<CalendarEvent, 'shared'>): EventKind =>
  event.shared ? 'shared' : 'mine';

type Span = Pick<CalendarEvent, 'date' | 'end_date'>;

/** The last day of an event (the first day for a one-day event). */
export const lastDay = (event: Span): string => event.end_date ?? event.date;

export const isMultiDay = (event: Span): boolean => !!event.end_date && event.end_date > event.date;

/** True when the event is on screen on this day. */
export const occursOn = (event: Span, day: string): boolean =>
  event.date <= day && day <= lastDay(event);

/**
 * "6 pm", "6 pm – 8 pm", "All day"; for multi-day events the times belong to the first and last
 * day ("6 pm on the first day, until 8 pm on the last").
 */
export function timeText(event: Pick<CalendarEvent, 'time' | 'end_time' | 'end_date' | 'date'>): string {
  const start = formatTime(event.time);
  const end = formatTime(event.end_time);
  if (!start) return 'All day';
  return end ? `${start} – ${end}` : start;
}

/** Short one-line "when": "Mon 8 Dec – Fri 18 Dec" or "Mon 8 Dec". */
export function rangeText(event: Span): string {
  return isMultiDay(event)
    ? `${formatShortDate(event.date)} – ${formatShortDate(event.end_date as string)}`
    : formatShortDate(event.date);
}

/** Long form for detail sheets: "Monday, 8 December 2026 – Friday, 18 December 2026". */
export function longRangeText(event: Span): string {
  return isMultiDay(event)
    ? `${formatLongDate(event.date)} – ${formatLongDate(event.end_date as string)}`
    : formatLongDate(event.date);
}
