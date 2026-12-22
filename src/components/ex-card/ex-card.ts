import { Component, input } from '@angular/core';

@Component({
  selector: 'ex-card',
  host: { class: 'block rounded-xl border border-slate-200 bg-white p-6' },
  template: `@if (heading()) {<h2 class="text-lg font-semibold">{{ heading() }}</h2>}<ng-content />`,
})
export class ExCard {
  readonly heading = input('');
}
