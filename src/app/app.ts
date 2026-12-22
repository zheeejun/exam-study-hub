import { Component, inject } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { FormsModule } from '@angular/forms';

type Page = string;
interface Note { id: string; cat: string; subject: string; title: string; content: string; }
interface Task { text: string; done: boolean; }
interface StudyData { notes: Note[]; tasks: Task[]; }

@Component({ selector: 'app-root', imports: [FormsModule, RouterLink, RouterOutlet], templateUrl: './app.html' })
export class App {
  readonly categories: Record<string, string[]> = {
    'A 共同基礎': ['國文', '憲法', '法學緒論', '英文', '兩岸關係'],
    'B 國安情報': ['情報學', '國家安全', '國安相關法規'],
    'C 一般行政': ['行政法', '行政學', '政治學', '公共政策'],
    'D 時事與申論': ['國際局勢', '國家安全事件', '科技與資安', '政府治理', '申論素材庫'],
  };
  readonly categoryNames = Object.keys(this.categories);
  readonly pages = [{ label: '總覽', path: '/dashboard' }, { label: '知識筆記', path: '/knowledge' }, { label: '讀書計畫', path: '/planner' }, { label: '題庫練習', path: '/practice' }, { label: '複習中心', path: '/revision' }, { label: '學習分析', path: '/analytics' }, { label: '系統設定', path: '/settings' }];
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  routeError = '';
  questionId = '';
  constructor() { this.router.events.pipe(filter(event => event instanceof NavigationEnd)).subscribe(() => this.syncRoute()); }
  private syncRoute(): void {
    const snapshot = this.route.snapshot.firstChild;
    if (!snapshot) return;
    this.page = snapshot.data['page'] as string;
    this.routeError = '';
    this.questionId = snapshot.paramMap.get('id') ?? '';
    if (this.page !== '知識筆記') { this.draft = null; return; }
    const slug = snapshot.paramMap.get('category');
    const noteId = snapshot.paramMap.get('noteId');
    if (!slug) { this.draft = null; return; }
    const category = this.categoryNames.find(name => name[0].toLowerCase() === slug.toLowerCase() || name === slug);
    if (!category) { this.routeError = '找不到這個筆記分類。'; this.draft = null; return; }
    this.category = category;
    if (noteId) {
      const note = this.data.notes.find(item => item.id === noteId && item.cat === category);
      this.draft = note ? { ...note } : null;
      if (!note) this.routeError = '找不到這篇筆記。';
    } else { this.draft = null; }
  }
  page: Page = '總覽';
  category = this.categoryNames[0];
  query = '';
  taskText = '';
  draft: Note | null = null;
  data: StudyData = this.load();

  private load(): StudyData {
    try {
      const value = JSON.parse(localStorage.getItem('exam-study-hub-v1') ?? 'null');
      if (value && Array.isArray(value.notes) && Array.isArray(value.tasks)) return value as StudyData;
    } catch { /* Leave existing data untouched until the user makes a change. */ }
    return { notes: [], tasks: [] };
  }
  save(): void { localStorage.setItem('exam-study-hub-v1', JSON.stringify(this.data)); }
  get pendingTasks(): Task[] { return this.data.tasks.filter(task => !task.done); }
  get recentNotes(): Note[] { return [...this.data.notes].reverse().slice(0, 5); }
  get visibleNotes(): Note[] {
    const query = this.query.trim().toLowerCase();
    return this.data.notes.filter(note => query ? `${note.title} ${note.content} ${note.subject} ${note.cat}`.toLowerCase().includes(query) : note.cat === this.category);
  }
  selectCategory(category: string): void { this.query = ''; void this.router.navigate(['/knowledge', category[0].toLowerCase()]); }
  openNote(note: Note): void { this.query = ''; void this.router.navigate(['/knowledge', note.cat[0].toLowerCase(), note.id]); }
  newNote(): void {
    const note: Note = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`, cat: this.category, subject: this.categories[this.category][0], title: '未命名筆記', content: '' };
    this.data.notes.push(note); this.save(); this.openNote(note);
  }
  saveNote(): void {
    if (!this.draft) return;
    const index = this.data.notes.findIndex(note => note.id === this.draft?.id);
    if (index >= 0) { this.data.notes[index] = { ...this.draft, title: this.draft.title.trim() || '未命名筆記' }; this.draft = { ...this.data.notes[index] }; this.save(); }
  }
  deleteNote(): void {
    if (this.draft && confirm('確定刪除這篇筆記？')) { this.data.notes = this.data.notes.filter(note => note.id !== this.draft?.id); this.draft = null; this.save(); void this.router.navigate(['/knowledge', this.category[0].toLowerCase()]); }
  }
  addTask(): void { const text = this.taskText.trim(); if (text) { this.data.tasks.push({ text, done: false }); this.taskText = ''; this.save(); } }
  deleteTask(task: Task): void { this.data.tasks = this.data.tasks.filter(item => item !== task); this.save(); }
}
