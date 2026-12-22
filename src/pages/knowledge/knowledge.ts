import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ExButton, ExInput } from '../../components';
import { Note, StudyStore, addDays } from '../../app/study-store';
import { NoteEditor } from './note-editor';

const ITEM = 'flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition';
const LABEL = 'text-[10px] font-semibold tracking-widest text-slate-400';

/**
 * Three panes: notebooks · note list · editor.
 * Path: /knowledge[/:category[/:noteId]]. Query params ?subject=&topic= narrow the list (and survive opening a note).
 */
@Component({
  selector: 'app-knowledge-page',
  imports: [RouterLink, ExButton, ExInput, NoteEditor],
  template: `
    <div class="grid overflow-hidden rounded-2xl border border-slate-200 bg-white lg:h-[calc(100vh-12rem)] lg:min-h-[560px] lg:grid-cols-[250px_310px_1fr]">
      <!-- Notebooks -->
      <aside class="overflow-y-auto border-b border-slate-200 bg-slate-50 p-5 lg:border-r lg:border-b-0" aria-label="筆記分類">
        <p class="text-xl font-bold">知識筆記</p><p class="mt-1 ${LABEL}">KNOWLEDGE LIBRARY</p>
        <a routerLink="/knowledge" (click)="store.noteQuery = ''" [class]="state(!selected())" class="mt-6 ${ITEM}"><span class="flex-1 font-medium">全部筆記</span><span class="text-xs text-slate-400">{{ store.data.notes.length }}</span></a>
        <p class="mt-6 mb-2 px-3 ${LABEL}">NOTEBOOKS</p>
        @for (cat of store.categoryNames; track cat) {
          <a [routerLink]="['/knowledge', store.slug(cat)]" (click)="store.noteQuery = ''" [class]="state(selected() === cat && !subject())" class="${ITEM}">
            <span class="grid size-5 place-items-center rounded bg-cyan-100 text-[10px] font-bold text-cyan-700">{{ cat[0] }}</span>
            <span class="flex-1 font-medium">{{ cat.slice(2) }}</span><span class="text-xs text-slate-400">{{ count(cat) }}</span>
          </a>
          <div class="mb-3 ml-5 border-l border-slate-200 pl-2">
            @for (subj of store.categories[cat]; track subj) {
              <a [routerLink]="['/knowledge', store.slug(cat)]" [queryParams]="{ subject: subj }" (click)="store.noteQuery = ''" [class]="state(selected() === cat && subject() === subj && !topic())" class="${ITEM} py-1.5!">
                <span class="flex-1">{{ subj }}</span><span class="text-xs text-slate-400">{{ count(cat, subj) }}</span>
              </a>
              @for (t of store.topics[subj] ?? []; track t) {
                <a [routerLink]="['/knowledge', store.slug(cat)]" [queryParams]="{ subject: subj, topic: t }" (click)="store.noteQuery = ''" [class]="state(selected() === cat && subject() === subj && topic() === t)" class="${ITEM} ml-3 py-1! text-xs">
                  <span class="flex-1">{{ t }}</span><span class="text-slate-400">{{ count(cat, subj, t) }}</span>
                </a>
              }
            }
          </div>
        }
      </aside>

      <!-- Note list -->
      <section class="flex min-h-0 flex-col border-b border-slate-200 lg:border-r lg:border-b-0">
        <div class="border-b border-slate-200 p-5">
          <div class="flex items-center justify-between gap-2"><h2 class="truncate text-lg font-semibold">{{ listTitle }}</h2><ex-button (click)="newNote()">＋ 新增</ex-button></div>
          <div class="mt-3"><ex-input [(value)]="store.noteQuery" placeholder="搜尋所有筆記" ariaLabel="搜尋所有筆記" /></div>
        </div>
        @if (routeError()) {<p role="alert" class="m-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{{ routeError() }}</p>}
        <div class="max-h-[60vh] flex-1 space-y-1 overflow-y-auto p-3 lg:max-h-none">
          @for (note of visibleNotes; track note.id) {
            <a [routerLink]="['/knowledge', store.slug(note.cat), note.id]" queryParamsHandling="preserve" [attr.aria-current]="note.id === noteId() ? 'page' : null"
              [class]="note.id === noteId() ? 'bg-cyan-50 ring-1 ring-cyan-200' : 'hover:bg-slate-50'" class="block rounded-xl p-4 transition">
              <strong class="block truncate">{{ note.title }}</strong>
              <p class="mt-1 line-clamp-2 text-sm text-slate-500">{{ preview(note.content) || '尚無內容' }}</p>
              <p class="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">{{ shortDate(note.updatedAt) }}<span class="size-1.5 rounded-full bg-cyan-400"></span>{{ note.subject }}{{ note.topic ? ' · ' + note.topic : '' }}
                @for (exam of note.exams ?? []; track exam) {<span class="rounded bg-cyan-50 px-1.5 text-cyan-700">{{ exam.replace(' 年考試', '') }}</span>}
              </p>
            </a>
          } @empty {<p class="p-4 text-sm text-slate-500">{{ store.noteQuery ? '找不到符合的筆記。' : '尚無筆記，開始建立你的知識庫。' }}</p>}
        </div>
      </section>

      <!-- Editor -->
      <section class="flex min-h-0 flex-col">
        @if (draft(); as note) {
          <app-note-editor [note]="note" />
        } @else {
          <div class="grid flex-1 place-items-center p-10 text-center text-slate-400"><div><p class="text-4xl">✎</p><p class="mt-3">選擇一篇筆記，或按「＋ 新增」開始撰寫。</p></div></div>
        }
      </section>
    </div>`,
})
export class KnowledgePage {
  readonly store = inject(StudyStore);
  private readonly router = inject(Router);
  // Bound from the URL by withComponentInputBinding().
  readonly category = input<string>(); // slug, e.g. 'b'
  readonly noteId = input<string>();
  readonly subject = input<string>();
  readonly topic = input<string>();

  /** Selected notebook's full name, or null for 全部筆記. */
  readonly selected = computed(() => { const slug = this.category(); return slug ? this.store.categoryFromSlug(slug) ?? null : null; });
  readonly draft = linkedSignal<Note | null>(() => {
    const note = this.store.data.notes.find(item => item.id === this.noteId());
    return note ? { ...note } : null;
  });
  readonly routeError = computed(() => {
    if (this.category() && !this.selected()) return '找不到這個筆記分類。';
    if (this.noteId() && !this.draft()) return '找不到這篇筆記。';
    return '';
  });

  get listTitle(): string { return this.store.noteQuery.trim() ? '搜尋結果' : this.topic() || this.subject() || this.selected() || '全部筆記'; }
  get visibleNotes(): Note[] {
    const query = this.store.noteQuery.trim().toLowerCase();
    const [cat, subject, topic] = [this.selected(), this.subject(), this.topic()];
    return this.store.data.notes
      .filter(note => query
        ? `${note.title} ${note.content} ${note.subject} ${note.topic ?? ''} ${note.cat} ${note.tags?.join(' ') ?? ''}`.toLowerCase().includes(query)
        : (!cat || note.cat === cat) && (!subject || note.subject === subject) && (!topic || note.topic === topic))
      .reverse().sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));
  }
  count(cat: string, subject?: string, topic?: string): number {
    return this.store.data.notes.filter(note => note.cat === cat && (!subject || note.subject === subject) && (!topic || note.topic === topic)).length;
  }
  state(active: boolean): string { return active ? 'bg-white text-cyan-700 shadow-sm' : 'text-slate-600 hover:bg-white/70'; }
  shortDate(iso?: string): string {
    if (!iso) return '';
    const today = this.store.today;
    if (iso === today) return '今天';
    if (iso === addDays(today, -1)) return '昨天';
    const [, m, d] = iso.split('-');
    return `${+m}/${+d}`;
  }

  newNote(): void {
    const cat = this.selected() ?? this.store.categoryNames[0];
    const subject = this.store.categories[cat].includes(this.subject() ?? '') ? this.subject() : undefined;
    const topic = subject && this.store.topics[subject]?.includes(this.topic() ?? '') ? this.topic() : undefined;
    const note = this.store.newNote(cat, subject, topic);
    this.store.noteQuery = '';
    void this.router.navigate(['/knowledge', this.store.slug(cat), note.id], { queryParamsHandling: 'preserve' });
  }
  /** Plain-text list preview: images and Markdown symbols stripped. */
  preview(content: string): string {
    return content.replace(/!\[[^\]]*]\([^)]*\)/g, '[圖片]').replace(/[#*>`|_~]+|-{3,}/g, ' ').replace(/\s+/g, ' ').trim();
  }
}
