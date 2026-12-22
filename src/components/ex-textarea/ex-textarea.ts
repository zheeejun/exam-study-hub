import { Component, input, model } from '@angular/core';

@Component({
  selector: 'ex-textarea',
  template: `<label class="block text-sm">{{ label() }}
    <textarea [value]="value()" (input)="value.set($any($event.target).value)" [placeholder]="placeholder()" [rows]="rows()"
      class="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 outline-cyan-400"></textarea>
  </label>`,
})
export class ExTextarea {
  readonly value = model('');
  readonly label = input('');
  readonly placeholder = input('');
  readonly rows = input(10);
}
