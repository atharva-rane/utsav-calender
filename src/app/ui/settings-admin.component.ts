import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CalendarStore } from '../core/calendar.store';
import { CATEGORY_PALETTE } from '../core/palette';
import { Category } from '../models';
import { IconComponent } from '../shared/icon.component';
import { ColorPickerComponent } from './color-picker.component';

type Page = 'home' | 'categories';

/**
 * The admin's Settings. For now it holds "Color coding for category": the admin creates
 * categories (Regular upasana, Holiday, ...) and gives each its own colour. Everyone then sees
 * events drawn in their category's colour.
 */
@Component({
  selector: 'app-settings-admin',
  standalone: true,
  imports: [FormsModule, IconComponent, ColorPickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <header class="page-bar">
        <button class="icon-btn" (click)="back()" [attr.aria-label]="page() === 'home' ? 'Back to calendar' : 'Back to settings'">
          <app-icon name="arrow_back" />
        </button>
        <div>
          <h1 class="page-title">{{ page() === 'home' ? 'Settings' : 'Color coding for category' }}</h1>
          <small>
            {{
              page() === 'home'
                ? 'Options that change how the calendar looks for everyone.'
                : 'Each category has its own colour. Events show in the colour of their category.'
            }}
          </small>
        </div>
      </header>

      <div class="page-body">
        @if (page() === 'home') {
          <section class="card">
            <button class="setting-row" (click)="page.set('categories')">
              <span class="setting-icon"><app-icon name="palette" /></span>
              <span class="grow">
                <b>Color coding for category</b>
                <small>
                  {{ store.categories().length }}
                  {{ store.categories().length === 1 ? 'category' : 'categories' }}
                  · colour your events by kind
                </small>
              </span>
              <app-icon name="chevron_right" />
            </button>
          </section>
        } @else {
          <!-- ============ Add a category ============ -->
          <form class="card" (ngSubmit)="add()" novalidate>
            <h2 class="card-title"><app-icon name="add" /> Add category</h2>

            <label class="stack">
              Category name
              <input
                name="new-category"
                [(ngModel)]="name"
                maxlength="40"
                autocomplete="off"
                placeholder="e.g. Regular upasana, Holiday"
              />
            </label>

            <div class="stack">
              <span>
                Colour
                <span class="optional">
                  ({{ free() }} of {{ total }} free; each colour can belong to one category)
                </span>
              </span>
              <app-color-picker [selected]="color()" [taken]="takenBy()" (picked)="color.set($event)" />
            </div>

            @if (error()) {
              <p class="err" role="alert">{{ error() }}</p>
            }
            <button class="btn btn-primary wide" type="submit" [disabled]="busy()">Add category</button>
          </form>

          <!-- ============ All categories ============ -->
          <section class="card">
            <h2 class="card-title">
              <app-icon name="palette" /> Categories
              <span class="count-pill">{{ store.categories().length }}</span>
            </h2>

            @for (category of store.categories(); track category.id) {
              <div class="cat-row">
                <i class="swatch big" [style.background]="category.color"></i>
                <b class="grow">{{ category.name }}</b>
                <button
                  class="btn btn-soft small"
                  (click)="startEdit(category)"
                  [attr.aria-expanded]="editingId() === category.id"
                >
                  {{ editingId() === category.id ? 'Close' : 'Edit' }}
                </button>
              </div>

              @if (editingId() === category.id) {
                <div class="u-edit">
                  <label class="stack">
                    Category name
                    <input name="edit-category" [(ngModel)]="editName" maxlength="40" autocomplete="off" />
                  </label>
                  <div class="stack">
                    <span>Colour</span>
                    <app-color-picker
                      [selected]="editColor()"
                      [taken]="takenByOthers()"
                      (picked)="editColor.set($event)"
                    />
                  </div>

                  @if (editError()) {
                    <p class="err" role="alert">{{ editError() }}</p>
                  }

                  @if (confirmingId() === category.id) {
                    <div class="confirm">
                      <span>Delete “{{ category.name }}”? Its events stay, in the default colours.</span>
                      <button class="btn btn-soft" (click)="confirmingId.set(null)">Cancel</button>
                      <button class="btn btn-danger" (click)="remove(category)">Delete</button>
                    </div>
                  } @else {
                    <div class="btn-row spread">
                      <button class="btn btn-soft danger-text" (click)="confirmingId.set(category.id)">
                        <app-icon name="delete" /> Delete
                      </button>
                      <button class="btn btn-primary" [disabled]="busy()" (click)="saveEdit(category)">
                        Save changes
                      </button>
                    </div>
                  }
                </div>
              }
            } @empty {
              <p class="empty-note">No categories yet. Add the first one above.</p>
            }
          </section>
        }
      </div>
    </div>
  `,
})
export class SettingsAdminComponent {
  protected readonly store = inject(CalendarStore);
  protected readonly page = signal<Page>('home');
  protected readonly total = CATEGORY_PALETTE.length;

  protected name = '';
  protected readonly color = signal('');
  protected readonly error = signal('');
  protected readonly busy = signal(false);

  protected readonly editingId = signal<number | null>(null);
  protected editName = '';
  protected readonly editColor = signal('');
  protected readonly editError = signal('');
  protected readonly confirmingId = signal<number | null>(null);

  /** Colours already used: hex -> category name. */
  protected readonly takenBy = computed(
    () => new Map(this.store.categories().map((c) => [c.color.toLowerCase(), c.name])),
  );
  /** The same, without the category being edited (it may keep its own colour). */
  protected readonly takenByOthers = computed(
    () =>
      new Map(
        this.store
          .categories()
          .filter((c) => c.id !== this.editingId())
          .map((c) => [c.color.toLowerCase(), c.name]),
      ),
  );
  protected readonly free = computed(() => this.total - this.takenBy().size);

  protected back(): void {
    if (this.page() === 'categories') this.page.set('home');
    else this.store.section.set('calendar');
  }

  protected async add(): Promise<void> {
    const name = this.name.trim();
    if (!name) return this.error.set('Enter a category name.');
    if (!this.color()) return this.error.set('Choose a colour for the category.');

    this.busy.set(true);
    this.error.set('');
    try {
      await this.store.addCategory(name, this.color());
      this.store.say(`${name} added`);
      this.name = '';
      this.color.set('');
    } catch (error) {
      this.error.set(this.store.errorMessage(error, 'Could not add the category'));
    } finally {
      this.busy.set(false);
    }
  }

  protected startEdit(category: Category): void {
    if (this.editingId() === category.id) return this.editingId.set(null);
    this.editName = category.name;
    this.editColor.set(category.color.toLowerCase());
    this.editError.set('');
    this.confirmingId.set(null);
    this.editingId.set(category.id);
  }

  protected async saveEdit(category: Category): Promise<void> {
    const name = this.editName.trim();
    if (!name) return this.editError.set('Enter a category name.');

    this.busy.set(true);
    this.editError.set('');
    try {
      await this.store.updateCategory(category.id, name, this.editColor());
      this.store.say('Category saved');
      this.editingId.set(null);
    } catch (error) {
      this.editError.set(this.store.errorMessage(error, 'Could not save the category'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async remove(category: Category): Promise<void> {
    try {
      await this.store.deleteCategory(category.id);
      this.store.say('Category deleted');
      this.editingId.set(null);
    } catch (error) {
      this.editError.set(this.store.errorMessage(error, 'Could not delete the category'));
    } finally {
      this.confirmingId.set(null);
    }
  }
}
