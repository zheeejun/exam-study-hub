import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ExButton, ExInput, ExMarkdownEditor, ExSelect, ExSelectOption, ExTagInput, ExTextarea } from '../../components';
import { Note, StudyStore, isMastered, isReviewDue, nextReviewDate } from '../../app/study-store';

/** Right pane of the knowledge page. Edits `note` (a copy) in place; 儲存 writes it to the store. */
@Component({
  selector: 'app-note-editor',
  imports: [RouterLink, ExButton, ExInput, ExMarkdownEditor, ExSelect, ExTagInput, ExTextarea],
  host: { class: 'flex min-h-0 flex-1 flex-col' },
  template: `
    @let n = note();
    <div class="flex items-center justify-between gap-3 border-b border-slate-200 px-8 py-4">
      <nav aria-label="筆記位置" class="flex min-w-0 items-center gap-2 truncate text-sm text-slate-500">
        <span class="size-1.5 shrink-0 rounded-full bg-cyan-400"></span>{{ n.cat }}<span aria-hidden="true">›</span>{{ n.subject }}
        @if (n.topic) {<span aria-hidden="true">›</span>{{ n.topic }}}
      </nav>
      <div class="flex shrink-0 gap-2"><ex-button (click)="save()">儲存</ex-button><ex-button variant="secondary" (click)="remove()">刪除</ex-button></div>
    </div>

    <div class="flex-1 overflow-y-auto px-8 py-6">
      <p class="text-xs text-slate-400">最後編輯 {{ n.updatedAt || '—' }}</p>
      <input [value]="n.title" (input)="n.title = $any($event.target).value" aria-label="筆記標題" placeholder="筆記標題" class="mt-2 w-full text-3xl font-bold outline-none placeholder:text-slate-300">

      <!-- 適用考試 + 複習狀態 -->
      <div class="mt-4 flex flex-wrap items-center gap-2">
        @for (exam of store.data.exams; track exam.name) {
          <button type="button" (click)="toggleExam(exam.name)" [attr.aria-pressed]="hasExam(exam.name)"
            [class]="hasExam(exam.name) ? 'border-cyan-500 bg-cyan-500 text-white' : 'border-slate-200 text-slate-500 hover:border-cyan-300'"
            class="rounded-full border px-3 py-1 text-xs font-medium transition">{{ hasExam(exam.name) ? '✓ ' : '' }}{{ exam.name }}</button>
        }
        <span class="mx-1 h-4 w-px bg-slate-200" aria-hidden="true"></span>
        <span [class]="review().tone" class="rounded-full px-3 py-1 text-xs font-medium">{{ review().label }}</span>
        <span class="text-xs text-slate-400">已複習 {{ n.reviews ?? 0 }} 次</span>
        <button type="button" (click)="store.markReviewed(n)" class="text-xs font-medium text-cyan-600 hover:underline">標記已複習</button>
      </div>

      <details class="mt-5 rounded-xl border border-slate-200 bg-slate-50/60" open>
        <summary class="cursor-pointer px-4 py-3 text-sm font-medium text-slate-600">筆記資訊</summary>
        <div class="grid gap-4 border-t border-slate-200 p-4 sm:grid-cols-2">
          <ex-select label="科目" [value]="n.subject" (valueChange)="setSubject($event)" [options]="store.categories[n.cat]" />
          @if (store.topics[n.subject]; as topics) {
            <ex-select label="主題" [value]="n.topic ?? ''" (valueChange)="n.topic = $event || undefined" [options]="topics" placeholder="不指定" />
          } @else {<span></span>}

          <ex-tag-input class="sm:col-span-2" label="標籤" [value]="n.tags ?? []" (valueChange)="n.tags = $event" />

          <div class="text-sm sm:col-span-2">
            <p>關聯筆記</p>
            <div class="mt-1 flex flex-wrap gap-2">
              @for (other of related(); track other.id) {
                <span class="flex items-center gap-1 rounded-lg border border-slate-200 bg-white py-1 pr-2 pl-3">
                  <a [routerLink]="['/knowledge', store.slug(other.cat), other.id]" class="hover:text-cyan-600">{{ other.title }}</a>
                  <button type="button" (click)="unrelate(other.id)" [attr.aria-label]="'移除關聯 ' + other.title" class="text-slate-400 hover:text-slate-700">×</button>
                </span>
              }
              <ex-select class="min-w-48" ariaLabel="新增關聯筆記" placeholder="＋ 新增關聯筆記" [options]="candidates()" (valueChange)="relate($event)" />
            </div>
            @if (backlinks().length) {
              <p class="mt-2 text-xs text-slate-400">被這些筆記關聯：
                @for (other of backlinks(); track other.id) {<a [routerLink]="['/knowledge', store.slug(other.cat), other.id]" class="mr-2 text-cyan-600 hover:underline">{{ other.title }}</a>}
              </p>
            }
          </div>

          <div class="sm:col-span-2">
            <ex-input type="url" label="來源網址" placeholder="https://" [value]="n.sourceUrl ?? ''" (valueChange)="n.sourceUrl = $event.trim() || undefined" />
            @if (isLink(n.sourceUrl)) {<a [href]="n.sourceUrl" target="_blank" rel="noopener noreferrer" class="mt-1 inline-block text-xs text-cyan-600 hover:underline">開啟來源 ↗</a>}
          </div>
          <ex-textarea class="sm:col-span-2" label="參考資料" [rows]="3" placeholder="書目、法條、文章…一行一筆" [value]="n.references ?? ''" (valueChange)="n.references = $event || undefined" />
        </div>
      </details>

      <ex-markdown-editor class="mt-5" [value]="n.content" (valueChange)="n.content = $event" ariaLabel="筆記內容"
        placeholder="開始撰寫筆記（Markdown）… 可貼上截圖，或用工具列插入表格與程式碼區塊。" />
    </div>
    <p class="border-t border-slate-100 px-8 py-2 text-right text-xs text-slate-400">{{ n.content.length }} 字</p>`,
})
export class NoteEditor {
  readonly store = inject(StudyStore);
  private readonly router = inject(Router);
  readonly note = input.required<Note>();

  // The note is mutated in place, so these recompute on change detection rather than via signals.
  related(): Note[] { return (this.note().related ?? []).map(id => this.store.data.notes.find(n => n.id === id)).filter(n => !!n); }
  backlinks(): Note[] { const id = this.note().id; return this.store.data.notes.filter(n => n.related?.includes(id) && !this.note().related?.includes(n.id)); }
  candidates(): ExSelectOption[] {
    const taken = new Set([this.note().id, ...(this.note().related ?? [])]);
    return this.store.data.notes.filter(n => !taken.has(n.id)).map(n => ({ value: n.id, label: `${n.title} · ${n.subject}` }));
  }
  review(): { label: string; tone: string } {
    const n = this.note();
    if (isMastered(n)) return { label: '已熟練', tone: 'bg-emerald-50 text-emerald-700' };
    if (isReviewDue(n, this.store.today)) return { label: '今日需複習', tone: 'bg-amber-50 text-amber-700' };
    const [, m, d] = (nextReviewDate(n) ?? '').split('-');
    return { label: `下次複習 ${+m}/${+d}`, tone: 'bg-cyan-50 text-cyan-700' };
  }

  hasExam(name: string): boolean { return !!this.note().exams?.includes(name); }
  toggleExam(name: string): void {
    const n = this.note();
    n.exams = this.hasExam(name) ? n.exams!.filter(e => e !== name) : [...(n.exams ?? []), name];
  }
  setSubject(subject: string): void {
    const n = this.note();
    n.subject = subject;
    if (!this.store.topics[subject]?.includes(n.topic ?? '')) n.topic = undefined;
  }
  relate(id: string): void { if (id) this.note().related = [...(this.note().related ?? []), id]; }
  unrelate(id: string): void { this.note().related = this.note().related?.filter(item => item !== id); }
  isLink(url?: string): boolean { return !!url && /^https?:\/\//i.test(url); }

  save(): void {
    const n = this.note();
    this.store.saveNote(n);
    n.title = n.title.trim() || '未命名筆記';
    n.updatedAt = this.store.today;
  }
  remove(): void {
    if (!confirm('確定刪除這篇筆記？')) return;
    this.store.deleteNote(this.note().id);
    void this.router.navigate(['/knowledge', this.store.slug(this.note().cat)], { queryParamsHandling: 'preserve' });
  }
}
