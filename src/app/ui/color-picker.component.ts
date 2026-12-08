import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { CATEGORY_PALETTE, inkFor } from '../core/palette';
import { IconComponent } from '../shared/icon.component';

/**
 * The palette of category colours. A colour already used by another category is dimmed and
 * cannot be chosen again, so every category keeps a colour of its own.
 */
@Component({
  selector: 'app-color-picker',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="swatches" role="radiogroup" aria-label="Category colour">
      @for (color of palette; track color.hex) {
        @let owner = taken().get(color.hex);
        <button
          type="button"
          role="radio"
          class="sw"
          [class.on]="selected() === color.hex"
          [class.taken]="!!owner"
          [disabled]="!!owner"
          [style.--sw]="color.hex"
          [style.--sw-ink]="ink(color.hex)"
          [attr.aria-checked]="selected() === color.hex"
          [attr.aria-label]="color.name + (owner ? ', already used by ' + owner : '')"
          [attr.title]="owner ? color.name + ' (used by ' + owner + ')' : color.name"
          (click)="picked.emit(color.hex)"
        >
          @if (selected() === color.hex) {
            <app-icon name="check" />
          }
        </button>
      }
    </div>
  `,
})
export class ColorPickerComponent {
  /** The chosen colour (#rrggbb) or '' for none yet. */
  readonly selected = input('');
  /** Colours used by other categories: hex -> that category's name. */
  readonly taken = input<Map<string, string>>(new Map());
  readonly picked = output<string>();

  protected readonly palette = CATEGORY_PALETTE;
  protected readonly ink = inkFor;
}
