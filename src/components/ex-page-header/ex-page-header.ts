import { Component, input } from '@angular/core';

@Component({
  selector: 'ex-page-header',
  host: { class: 'mb-7 block' },
  template: `<p class="text-xs font-semibold tracking-widest text-cyan-500">{{ eyebrow() }}</p>
    <h1 class="mt-2 text-3xl font-bold">{{ heading() }}</h1>
    @if (subtitle()) {<p class="mt-2 text-slate-500">{{ subtitle() }}</p>}`,
})
export class ExPageHeader {
  readonly eyebrow = input('WORKSPACE');
  readonly heading = input.required<string>();
  readonly subtitle = input('');
}
