import { Injectable } from '@angular/core';

export interface Note {
  id: string; cat: string; subject: string; topic?: string; title: string; content: string;
  updatedAt?: string; reviewedAt?: string; reviews?: number; // ISO dates (YYYY-MM-DD); absent on notes saved before this field existed
  tags?: string[];
  related?: string[]; // ids of other notes
  sourceUrl?: string;
  references?: string; // free text, one reference per line
  exams?: string[]; // Exam.name values this note applies to
}
export interface Task { text: string; done: boolean; date?: string; }
export interface StudySession { date: string; minutes: number; }
export interface Exam { name: string; date: string; }
interface StudyData { notes: Note[]; tasks: Task[]; sessions: StudySession[]; exams: Exam[]; }

const STORAGE_KEY = 'exam-study-hub-v1';
/** Days until the next review, indexed by how many times a note has been reviewed. */
const REVIEW_INTERVALS = [1, 2, 4, 7, 15, 30];
export const WEEKLY_GOAL_HOURS = 20;

// Local-calendar date helpers. Dates are stored as 'YYYY-MM-DD' strings, so they compare correctly as strings.
export function isoDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function parse(iso: string): Date { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); }
export function addDays(iso: string, days: number): string { const date = parse(iso); date.setDate(date.getDate() + days); return isoDate(date); }
export function daysBetween(from: string, to: string): number { return Math.round((parse(to).getTime() - parse(from).getTime()) / 86_400_000); }
/** Next review date, or null when the note has no dates yet (treated as due now). */
export function nextReviewDate(note: Note): string | null {
  const base = note.reviewedAt ?? note.updatedAt;
  return base ? addDays(base, REVIEW_INTERVALS[Math.min(note.reviews ?? 0, REVIEW_INTERVALS.length - 1)]) : null;
}
export function isReviewDue(note: Note, today: string): boolean {
  const next = nextReviewDate(note);
  return !next || next <= today;
}
/** Reviewed on every interval in the schedule. */
export function isMastered(note: Note): boolean { return (note.reviews ?? 0) >= REVIEW_INTERVALS.length; }

@Injectable({ providedIn: 'root' })
export class StudyStore {
  readonly categories: Record<string, string[]> = {
    'A 共同基礎': ['國文', '憲法', '法學緒論', '英文', '兩岸關係'],
    'B 國安情報': ['情報學', '國家安全', '國安相關法規'],
    'C 一般行政': ['行政法', '行政學', '政治學', '公共政策'],
    'D 時事與申論': ['國際局勢', '國家安全事件', '科技與資安', '政府治理', '申論素材庫'],
  };
  /** Optional sub-topics, keyed by subject. */
  readonly topics: Partial<Record<string, string[]>> = {
    '情報學': ['情報基本概念', '情報蒐集與處理', '情報分析', '反情報', '各國情報制度'],
    '國家安全': ['傳統安全', '非傳統安全', '國家安全戰略'],
  };
  readonly categoryNames = Object.keys(this.categories);
  data: StudyData = this.load();
  /** Knowledge-page search text. Kept here (not persisted) so it survives opening a note, which recreates the page. */
  noteQuery = '';

  private load(): StudyData {
    // ponytail: placeholder exam dates; the user corrects them from the dashboard's 更改日期.
    const exams: Exam[] = [{ name: '116 年考試', date: '2027-07-10' }, { name: '117 年考試', date: '2028-07-08' }];
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
      if (value && Array.isArray(value.notes) && Array.isArray(value.tasks)) {
        return { notes: value.notes, tasks: value.tasks, sessions: Array.isArray(value.sessions) ? value.sessions : [], exams: Array.isArray(value.exams) ? value.exams : exams };
      }
    } catch { /* Leave existing data untouched until the user makes a change. */ }
    return { notes: [], tasks: [], sessions: [], exams };
  }
  save(): void {
    // ponytail: everything (images included) lives in localStorage, ~5 MB per site. Move to IndexedDB if notes outgrow it.
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data)); }
    catch { alert('儲存空間已滿，這次變更沒有存檔。請刪除部分圖片或筆記後再試。'); }
  }

  get today(): string { return isoDate(); }
  get pendingTasks(): Task[] { return this.data.tasks.filter(task => !task.done); }
  /** Unfinished tasks due today or earlier; undated tasks count as today's. */
  get todayTasks(): Task[] { return this.pendingTasks.filter(task => !task.date || task.date <= this.today); }
  get dueNotes(): Note[] { return this.data.notes.filter(note => isReviewDue(note, this.today)); }
  get recentNotes(): Note[] {
    return [...this.data.notes].reverse().sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')).slice(0, 5);
  }

  minutesOn(date: string): number { return this.data.sessions.filter(s => s.date === date).reduce((sum, s) => sum + s.minutes, 0); }
  get weekMinutes(): number {
    const monday = addDays(this.today, -((new Date().getDay() + 6) % 7));
    return this.data.sessions.filter(s => s.date >= monday && s.date <= this.today).reduce((sum, s) => sum + s.minutes, 0);
  }
  /** Consecutive days with study time, counting back from today (or yesterday, if nothing is logged yet today). */
  get streak(): number {
    let day = this.minutesOn(this.today) ? this.today : addDays(this.today, -1);
    let count = 0;
    while (this.minutesOn(day) > 0) { count++; day = addDays(day, -1); }
    return count;
  }
  /** Per note set: how many of its subjects have at least one note. */
  get subjectProgress(): { cat: string; covered: number; total: number }[] {
    return this.categoryNames.map(cat => {
      const subjects = this.categories[cat];
      const covered = subjects.filter(subject => this.data.notes.some(note => note.cat === cat && note.subject === subject)).length;
      return { cat, covered, total: subjects.length };
    });
  }

  /** Route slug for a category: its leading letter, lower-cased ('A 共同基礎' → 'a'). */
  slug(category: string): string { return category[0].toLowerCase(); }
  categoryFromSlug(slug: string): string | undefined {
    return this.categoryNames.find(name => this.slug(name) === slug.toLowerCase() || name === slug);
  }

  logStudy(minutes: number): void { this.data.sessions.push({ date: this.today, minutes }); this.save(); }
  addTask(text: string, date = this.today): void { this.data.tasks.push({ text, done: false, date }); this.save(); }
  deleteTask(task: Task): void { this.data.tasks = this.data.tasks.filter(item => item !== task); this.save(); }
  completeTask(task: Task): void { task.done = true; this.save(); }

  newNote(category: string, subject = this.categories[category][0], topic?: string): Note {
    const note: Note = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`, cat: category, subject, topic, title: '未命名筆記', content: '', updatedAt: this.today };
    this.data.notes.push(note); this.save();
    return note;
  }
  saveNote(draft: Note): void {
    const index = this.data.notes.findIndex(note => note.id === draft.id);
    if (index >= 0) { this.data.notes[index] = { ...this.data.notes[index], ...draft, title: draft.title.trim() || '未命名筆記', updatedAt: this.today }; this.save(); }
  }
  /** Records a review on the stored note; also updates `note` when it is an editor's copy. */
  markReviewed(note: Note): void {
    const stored = this.data.notes.find(item => item.id === note.id) ?? note;
    stored.reviewedAt = this.today;
    stored.reviews = (stored.reviews ?? 0) + 1;
    Object.assign(note, { reviewedAt: stored.reviewedAt, reviews: stored.reviews });
    this.save();
  }
  deleteNote(id: string): void {
    this.data.notes = this.data.notes.filter(note => note.id !== id);
    for (const note of this.data.notes) if (note.related?.includes(id)) note.related = note.related.filter(item => item !== id);
    this.save();
  }
}
