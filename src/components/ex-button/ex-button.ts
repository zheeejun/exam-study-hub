import { Component, input } from '@angular/core';

/** Clicks bubble from the inner <button>, so `(click)` on <ex-button> just works; type="submit" submits the parent form. */
@Component({
  selector: 'ex-button',
  host: { class: 'contents' },
  template: `<button [type]="type()" [class]="variant() === 'primary' ? 'bg-cyan-500 font-medium text-white hover:bg-cyan-600' : 'bg-cyan-50 text-cyan-700 hover:bg-cyan-100'" class="rounded-lg px-4 py-2 text-sm transition"><ng-content /></button>`,
})
export class ExButton {
  readonly variant = input<'primary' | 'secondary'>('primary');
  readonly type = input<'button' | 'submit'>('button');
}
