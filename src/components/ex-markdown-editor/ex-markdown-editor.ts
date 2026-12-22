import { Component, ElementRef, computed, input, model, signal, viewChild } from '@angular/core';
import { marked } from 'marked';

interface Tool { icon: string; label: string; before: string; after?: string; placeholder?: string; block?: boolean; }

const TOOLS: Tool[] = [
  { icon: 'B', label: '粗體', before: '**', after: '**', placeholder: '粗體文字' },
  { icon: 'I', label: '斜體', before: '*', after: '*', placeholder: '斜體文字' },
  { icon: 'H', label: '標題', before: '## ', placeholder: '標題', block: true },
  { icon: '❝', label: '引用', before: '> ', placeholder: '引用文字', block: true },
  { icon: '•', label: '清單', before: '- ', placeholder: '項目', block: true },
  { icon: '1.', label: '編號清單', before: '1. ', placeholder: '項目', block: true },
  { icon: '🔗', label: '連結', before: '[', after: '](https://)', placeholder: '連結文字' },
  { icon: '</>', label: '程式碼區塊', before: '```\n', after: '\n```\n', placeholder: '程式碼', block: true },
  { icon: '▦', label: '表格', before: '| 欄位 | 欄位 |\n| --- | --- |\n| ', after: ' | 內容 |\n', placeholder: '內容', block: true },
];
const MAX_IMAGE_WIDTH = 1200;

/**
 * Markdown textarea with a toolbar, image upload/paste and a rendered preview (GFM: tables, fenced code).
 * Images are embedded as downscaled WebP data URLs. Preview HTML goes through Angular's sanitizer via [innerHTML].
 */
@Component({
  selector: 'ex-markdown-editor',
  host: { class: 'block' },
  template: `
    <div class="overflow-hidden rounded-xl border border-slate-200">
      <div class="flex flex-wrap items-center gap-0.5 border-b border-slate-200 bg-slate-50 px-2 py-1.5" role="toolbar" aria-label="Markdown 工具列">
        @for (tool of tools; track tool.label) {
          <button type="button" (click)="apply(tool)" [title]="tool.label" [attr.aria-label]="tool.label" [disabled]="preview()"
            class="min-w-8 rounded px-2 py-1 text-sm font-semibold text-slate-600 hover:bg-white disabled:opacity-40" [class.italic]="tool.icon === 'I'">{{ tool.icon }}</button>
        }
        <button type="button" (click)="file.click()" title="插入圖片" aria-label="插入圖片" class="min-w-8 rounded px-2 py-1 text-sm hover:bg-white">🖼</button>
        <input #file type="file" accept="image/*" class="hidden" (change)="upload(file)">
        <div class="ml-auto flex rounded-lg bg-white p-0.5 text-xs" role="group" aria-label="檢視模式">
          <button type="button" (click)="preview.set(false)" [attr.aria-pressed]="!preview()" [class]="!preview() ? 'bg-cyan-500 text-white' : 'text-slate-500'" class="rounded-md px-3 py-1">編輯</button>
          <button type="button" (click)="preview.set(true)" [attr.aria-pressed]="preview()" [class]="preview() ? 'bg-cyan-500 text-white' : 'text-slate-500'" class="rounded-md px-3 py-1">預覽</button>
        </div>
      </div>
      @if (preview()) {
        @if (value().trim()) {<div class="ex-markdown min-h-[50vh] px-6 py-5" [innerHTML]="html()"></div>}
        @else {<p class="min-h-[50vh] px-6 py-5 text-slate-400">尚無內容。</p>}
      } @else {
        <textarea #area [value]="value()" (input)="value.set(area.value)" (paste)="paste($event)" [attr.aria-label]="ariaLabel()" [placeholder]="placeholder()"
          class="block min-h-[50vh] w-full resize-y px-6 py-5 font-mono text-sm leading-7 text-slate-700 outline-none placeholder:text-slate-300"></textarea>
      }
    </div>`,
})
export class ExMarkdownEditor {
  readonly value = model('');
  readonly ariaLabel = input('Markdown 內容');
  readonly placeholder = input('');
  readonly preview = signal(false);
  readonly tools = TOOLS;
  readonly html = computed(() => marked.parse(this.value(), { async: false, gfm: true, breaks: true }));
  private readonly area = viewChild<ElementRef<HTMLTextAreaElement>>('area');

  apply(tool: Tool): void {
    const el = this.area()?.nativeElement;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end, value } = el;
    const selected = value.slice(start, end) || tool.placeholder || '';
    const lead = tool.block && start > 0 && value[start - 1] !== '\n' ? '\n' : '';
    const textStart = start + lead.length + tool.before.length;
    this.insert(lead + tool.before + selected + (tool.after ?? ''), start, end);
    el.setSelectionRange(textStart, textStart + selected.length); // select the placeholder/selection so typing replaces it
  }

  async upload(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (file) await this.insertImage(file);
  }
  paste(event: ClipboardEvent): void {
    const file = Array.from(event.clipboardData?.files ?? []).find(item => item.type.startsWith('image/'));
    if (file) { event.preventDefault(); void this.insertImage(file); }
  }

  private async insertImage(file: File): Promise<void> {
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, MAX_IMAGE_WIDTH / bitmap.width);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const alt = file.name.replace(/\.[^.]+$/, '').replace(/[[\]]/g, '') || '圖片';
      const el = this.area()?.nativeElement;
      const at = el ? el.selectionStart : this.value().length;
      this.insert(`\n![${alt}](${canvas.toDataURL('image/webp', 0.8)})\n`, at, el ? el.selectionEnd : at);
    } catch { alert('無法讀取這張圖片。'); }
  }

  /** Replaces [start, end) with text in the textarea (or the value, in preview mode) and emits the new value. */
  private insert(text: string, start: number, end: number): void {
    const el = this.area()?.nativeElement;
    if (!el) { const value = this.value(); this.value.set(value.slice(0, start) + text + value.slice(end)); return; }
    el.focus();
    el.setRangeText(text, start, end, 'end');
    this.value.set(el.value);
  }
}
