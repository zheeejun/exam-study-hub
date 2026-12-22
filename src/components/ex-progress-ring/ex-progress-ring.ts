import { Component, computed, input } from '@angular/core';

const CIRCUMFERENCE = 2 * Math.PI * 42;

/** Circular progress (0–100). Projected content sits in the middle of the ring. */
@Component({
  selector: 'ex-progress-ring',
  host: { class: 'relative grid shrink-0 place-items-center', '[style.width.px]': 'size()', '[style.height.px]': 'size()', role: 'img', '[attr.aria-label]': 'label() + " " + clamped() + "%"' },
  template: `
    <svg viewBox="0 0 100 100" class="absolute inset-0 -rotate-90">
      <circle cx="50" cy="50" r="42" fill="none" stroke-width="8" class="stroke-cyan-100" />
      <circle cx="50" cy="50" r="42" fill="none" stroke-width="8" stroke-linecap="round" class="stroke-cyan-500 transition-all" [attr.stroke-dasharray]="dash()" />
    </svg>
    <div class="relative text-center"><ng-content /></div>`,
})
export class ExProgressRing {
  readonly value = input(0);
  readonly size = input(140);
  readonly label = input('進度');
  readonly clamped = computed(() => Math.round(Math.min(100, Math.max(0, this.value()))));
  readonly dash = computed(() => `${(this.clamped() / 100) * CIRCUMFERENCE} ${CIRCUMFERENCE}`);
}
