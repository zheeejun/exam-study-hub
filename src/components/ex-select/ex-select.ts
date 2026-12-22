import { Component, input, model } from '@angular/core';

export type ExSelectOption = string | { value: string; label: string };

@Component({
  selector: 'ex-select',
  template: `<label class="block text-sm">{{ label() }}
    <select (change)="value.set($any($event.target).value)" [attr.aria-label]="ariaLabel() || null" class="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 outline-cyan-400" [class.mt-1]="!!label()">
      @if (placeholder()) {<option value="" [selected]="!value()">{{ placeholder() }}</option>}
      @for (option of options(); track valueOf(option)) {<option [value]="valueOf(option)" [selected]="valueOf(option) === value()">{{ labelOf(option) }}</option>}
    </select>
  </label>`,
})
export class ExSelect {
  readonly value = model('');
  readonly options = input<readonly ExSelectOption[]>([]);
  readonly label = input('');
  readonly ariaLabel = input('');
  /** When set, adds a first, empty-valued option with this text. */
  readonly placeholder = input('');
  valueOf(option: ExSelectOption): string { return typeof option === 'string' ? option : option.value; }
  labelOf(option: ExSelectOption): string { return typeof option === 'string' ? option : option.label; }
}
