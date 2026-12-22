import { Component, input, model } from '@angular/core';

/** Two-way bind with [(value)]. Without a label, pass ariaLabel. */
@Component({
  selector: 'ex-input',
  template: `<label class="block text-sm">{{ label() }}
    <input [type]="type()" [value]="value()" (input)="value.set($any($event.target).value)" [placeholder]="placeholder()" [attr.aria-label]="ariaLabel() || null"
      class="block w-full rounded-lg border border-slate-200 px-3 py-2 outline-cyan-400" [class.mt-1]="!!label()">
  </label>`,
})
export class ExInput {
  readonly value = model('');
  readonly label = input('');
  readonly placeholder = input('');
  readonly ariaLabel = input('');
  readonly type = input('text');
}
