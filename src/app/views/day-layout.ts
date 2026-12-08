import { CalendarEvent } from '../models';
import { toMinutes } from '../date-utils';

/** An event without an end time is drawn as a block of this length. */
const BLOCK_MINUTES = 60;
/** The shortest block drawn, so a 15-minute event still has room for its title. */
const MIN_BLOCK_MINUTES = 30;

export interface PositionedEvent {
  event: CalendarEvent;
  start: number; // minutes since midnight
  length: number; // minutes the block lasts (up to midnight at most)
  lane: number; // 0-based column among overlapping events
  lanes: number; // how many columns the overlapping group needs
}

/**
 * Place a day's timed events on the grid. Events that overlap in time are
 * put side by side instead of on top of each other.
 */
export function layoutDay(events: CalendarEvent[], dayKey: string): PositionedEvent[] {
  const timed = events
    // Timed events are drawn on their first day; later days of a multi-day event are all-day.
    .filter((event) => event.time && event.date === dayKey)
    .map((event) => {
      const start = toMinutes(event.time as string);
      // The end time only shortens/lengthens the block when it ends on the same day.
      const end = event.end_time && !event.end_date ? toMinutes(event.end_time) : start + BLOCK_MINUTES;
      const length = Math.min(24 * 60 - start, Math.max(MIN_BLOCK_MINUTES, end - start));
      return { event, start, length };
    })
    .sort((a, b) => a.start - b.start);

  const result: PositionedEvent[] = [];
  let group: PositionedEvent[] = [];
  let laneEnds: number[] = []; // end time of the last event in each lane
  let groupEnd = -1;

  const closeGroup = () => {
    for (const item of group) item.lanes = laneEnds.length;
    result.push(...group);
    group = [];
    laneEnds = [];
  };

  for (const { event, start, length } of timed) {
    if (start >= groupEnd) closeGroup(); // no overlap with the previous group

    let lane = laneEnds.findIndex((end) => end <= start);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = start + length;

    group.push({ event, start, length, lane, lanes: 1 });
    groupEnd = Math.max(groupEnd, start + length);
  }
  closeGroup();

  return result;
}
