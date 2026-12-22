import { Component, input, model } from '@angular/core';

/** Chips editor for a string[]: type, then Enter or comma (，too) to add; × removes. Bind with [(value)]. */
@Component({
  selector: 'ex-tag-input',
  template: `<label class="block text-sm">{{ label() }}
    <span class="mt-1 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5 focus-within:outline-2 focus-within:outline-cyan-400">
      @for (tag of value(); track tag) {
        <span class="flex items-center gap-1 rounded-full bg-cyan-50 px-2.5 py-0.5 text-xs text-cyan-700">#{{ tag }}
          <button type="button" (click)="remove(tag)" [attr.aria-label]="'移除標籤 ' + tag" class="hover:text-cyan-900">×</button>
        </span>
      }
      <input #box [placeholder]="placeholder()" (keydown.enter)="onEnter($event, box)" (input)="onInput(box)" (blur)="add(box)" class="min-w-24 flex-1 py-0.5 outline-none">
    </span>
  </label>`,
})
export class ExTagInput {
  readonly value = model<string[]>([]);
  readonly label = input('');
  readonly placeholder = input('輸入後按 Enter');

  onEnter(event: Event, box: HTMLInputElement): void {
    if ((event as KeyboardEvent).isComposing) return; // Enter that confirms a Chinese IME candidate
    event.preventDefault();
    this.add(box);
  }
  onInput(box: HTMLInputElement): void { if (/[,，]/.test(box.value)) this.add(box); }
  add(box: HTMLInputElement): void {
    const tags = box.value.split(/[,，]/).map(tag => tag.trim().replace(/^#/, '')).filter(Boolean);
    box.value = '';
    if (tags.length) this.value.set([...new Set([...this.value(), ...tags])]);
  }
  remove(tag: string): void { this.value.set(this.value().filter(item => item !== tag)); }
}
