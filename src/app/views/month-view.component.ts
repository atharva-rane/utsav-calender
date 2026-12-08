import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { CalendarStore } from '../core/calendar.store';
import { WEEKDAYS } from '../date-utils';
import { eventKind, lastDay } from '../event-utils';
import { Category } from '../models';
import { layoutWeek } from './month-layout';

/** Height (px) of the date number row, of one strip, and of the "+N more" row in a week. */
const NUMBER_ROW = 30;
const STRIP_ROW = 20;
const MORE_ROW = 15;
const MIN_LANES = 1;
const MAX_LANES = 6;

/**
 * Month grid in the style of Google Calendar: every event is a coloured strip with its title,
 * and an event that lasts several days is ONE long strip across those days.
 *
 * Tapping anywhere on a day opens the day sheet (strips let taps through to the day below).
 * A strip is coloured by its category; events without a category use indigo for the admin's
 * shared events and teal for your own private ones.
 */
@Component({
  selector: 'app-month-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="m-dow">
      @for (name of weekdays; track name) {
        <span>{{ name }}</span>
      }
    </div>

    <div class="m-grid" #grid [style.--rows]="weeks().length">
      @for (week of weeks(); track week.key) {
        <div class="m-week" [style.--lanes]="lanes()">
          @for (day of week.days; track day.key; let i = $index) {
            @let count = store.eventsOn(day.key).length;
            <button
              class="m-cell"
              [class.out]="day.date.getMonth() !== store.cursor().getMonth()"
              [class.today]="day.key === store.todayKey()"
              [style.grid-column]="i + 1"
              (click)="store.openDay(day.date)"
              [attr.aria-label]="label(day.date, count)"
            >
              <span class="num" [class.today]="day.key === store.todayKey()">
                {{ day.date.getDate() }}
              </span>
            </button>
          }

          @for (seg of week.segments; track seg.event.id) {
            <span
              [class]="'m-seg kind-' + kind(seg.event)"
              [class.has-cat]="!!store.colorOf(seg.event)"
              [class.from-prev]="seg.continuesFromPrev"
              [class.to-next]="seg.continuesToNext"
              [style.--cat]="store.colorOf(seg.event)"
              [style.--cat-ink]="store.inkOf(seg.event)"
              [style.grid-column]="seg.col + 1 + ' / span ' + seg.span"
              [style.grid-row]="seg.lane + 2"
              [attr.title]="seg.event.title"
              >{{ seg.event.title }}</span
            >
          }

          @for (extra of week.more; track $index) {
            @if (extra) {
              <span
                class="m-more"
                [style.grid-column]="$index + 1"
                [style.grid-row]="lanes() + 2"
                >+{{ extra }} more</span
              >
            }
          }
        </div>
      }
    </div>

    <div class="m-legend">
      @for (category of monthCategories(); track category.id) {
        <span class="legend-cat">
          <i class="swatch" [style.background]="category.color"></i> {{ category.name }}
        </span>
      }
      <span><i class="dot kind-shared"></i> {{ sharedLabel() }}</span>
      <span><i class="dot kind-mine"></i> {{ mineLabel() }}</span>
      <span class="grow"></span>
      <span class="m-count">
        {{ store.monthCount() }} {{ store.monthCount() === 1 ? 'event' : 'events' }} this month
      </span>
    </div>
  `,
})
export class MonthViewComponent {
  protected readonly store = inject(CalendarStore);
  protected readonly weekdays = WEEKDAYS;
  protected readonly kind = eventKind;
  private readonly grid = viewChild.required<ElementRef<HTMLElement>>('grid');

  /** How many strips fit in a week row; measured from the real row height. */
  protected readonly lanes = signal(3);

  /** Five weeks when the sixth would only show days of the next month. */
  private readonly days = computed(() => {
    const all = this.store.monthDays();
    const month = this.store.cursor().getMonth();
    return all.slice(35).every((day) => day.date.getMonth() !== month) ? all.slice(0, 35) : all;
  });

  protected readonly weeks = computed(() => {
    const days = this.days();
    const events = this.store.events();
    const maxLanes = this.lanes();
    return Array.from({ length: days.length / 7 }, (_, i) =>
      layoutWeek(days.slice(i * 7, i * 7 + 7), events, maxLanes),
    );
  });

  protected readonly sharedLabel = computed(() =>
    this.store.auth.isAdmin() ? 'Shared with users' : 'From admin',
  );
  protected readonly mineLabel = computed(() =>
    this.store.auth.isAdmin() ? 'Private' : 'My events',
  );

  /** Categories that actually appear on screen this month (the legend). */
  protected readonly monthCategories = computed<Category[]>(() => {
    const days = this.days();
    const first = days[0].key;
    const last = days[days.length - 1].key;
    const used = new Set<number>();
    for (const event of this.store.events()) {
      if (event.category_id && event.date <= last && lastDay(event) >= first) {
        used.add(event.category_id);
      }
    }
    return this.store.categories().filter((category) => used.has(category.id));
  });

  constructor() {
    const destroyRef = inject(DestroyRef);

    // Fit as many strips as the screen allows: tall rows show more, small phones show fewer.
    afterNextRender(() => {
      const el = this.grid().nativeElement;
      const measure = () => {
        const style = getComputedStyle(el);
        const rows = this.weeks().length;
        const gap = parseFloat(style.rowGap) || 0;
        const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
        const rowHeight = (el.clientHeight - padding - gap * (rows - 1)) / rows;
        const fit = Math.floor((rowHeight - NUMBER_ROW - MORE_ROW) / STRIP_ROW);
        this.lanes.set(Math.min(MAX_LANES, Math.max(MIN_LANES, fit)));
      };
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(el);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected label(date: Date, count: number): string {
    const text = date.toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' });
    return count ? `${text}, ${count} ${count === 1 ? 'event' : 'events'}` : text;
  }
}
