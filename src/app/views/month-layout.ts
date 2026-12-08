import { dayDiff } from '../date-utils';
import { isMultiDay, lastDay } from '../event-utils';
import { CalendarEvent, Day } from '../models';

/** One event's strip inside one week row (an event that spans two weeks has two segments). */
export interface Segment {
  event: CalendarEvent;
  col: number; // 0-6, the day the strip starts on in this week
  span: number; // how many days it covers in this week
  lane: number; // 0-based row among the week's strips
  continuesFromPrev: boolean; // the event began in an earlier week
  continuesToNext: boolean; // the event goes on into the next week
}

export interface WeekLayout {
  key: string;
  days: Day[];
  /** Strips that fit; the rest are counted in `more`. */
  segments: Segment[];
  /** Per day: how many events did not fit under the strips ("+2 more"). */
  more: number[];
}

/** Longer strips first (like Google Calendar), then earlier start, then time, then id. */
const byImportance = (a: CalendarEvent, b: CalendarEvent) =>
  Number(isMultiDay(b)) - Number(isMultiDay(a)) ||
  a.date.localeCompare(b.date) ||
  (a.time ?? '').localeCompare(b.time ?? '') ||
  a.id - b.id;

/**
 * Lay the events of one week out as horizontal strips. Each strip takes the first lane (row)
 * that is free on all of its days, so strips never overlap. Events beyond `maxLanes` rows are
 * only counted per day.
 */
export function layoutWeek(days: Day[], events: CalendarEvent[], maxLanes: number): WeekLayout {
  const first = days[0].key;
  const last = days[days.length - 1].key;

  const inWeek = events
    .filter((event) => event.date <= last && lastDay(event) >= first)
    .sort(byImportance);

  const lanes: boolean[][] = []; // lanes[lane][col] = taken
  const segments: Segment[] = [];
  const more = days.map(() => 0);

  for (const event of inWeek) {
    const col = Math.max(0, dayDiff(first, event.date));
    const endCol = Math.min(days.length - 1, dayDiff(first, lastDay(event)));
    const span = endCol - col + 1;

    let lane = lanes.findIndex((taken) => taken.slice(col, endCol + 1).every((used) => !used));
    if (lane === -1) lane = lanes.length;
    if (lane >= maxLanes) {
      for (let c = col; c <= endCol; c++) more[c]++;
      continue;
    }

    (lanes[lane] ??= days.map(() => false)).fill(true, col, endCol + 1);
    segments.push({
      event,
      col,
      span,
      lane,
      continuesFromPrev: event.date < first,
      continuesToNext: lastDay(event) > last,
    });
  }

  return { key: first, days, segments, more };
}
