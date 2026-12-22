import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ExButton, ExCard, ExInput, ExPageHeader, ExProgressRing } from '../../components';
import { Exam, StudyStore, WEEKLY_GOAL_HOURS, daysBetween } from '../../app/study-store';

const EYEBROW = 'text-xs font-semibold tracking-widest text-cyan-600';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink, ExButton, ExCard, ExInput, ExPageHeader, ExProgressRing],
  template: `
    <ex-page-header eyebrow="YOUR STUDY SPACE" heading="備考總覽" subtitle="讓每一天的累積，成為考場上的底氣。" />
    <div class="grid items-start gap-5 lg:grid-cols-[1fr_340px]">
      <div class="space-y-5">
        <!-- Weekly Progress -->
        <section class="flex flex-col gap-6 rounded-2xl bg-cyan-50 p-8 sm:flex-row sm:items-center">
          <div class="flex-1">
            <span class="rounded-full border border-cyan-200 px-3 py-1 ${EYEBROW}">WEEKLY PROGRESS</span>
            <h2 class="mt-4 text-2xl font-bold">本週已讀 {{ weekHours }} / {{ goalHours }} 小時</h2>
            <p class="mt-2 text-slate-500">{{ weekHours >= goalHours ? '本週目標達成，太棒了！' : '距離本週目標還差 ' + round(goalHours - weekHours) + ' 小時。' }}</p>
            <form class="mt-6 flex flex-wrap items-center gap-3" (submit)="$event.preventDefault(); logStudy()">
              <ex-input class="w-32" type="number" [(value)]="minutes" placeholder="分鐘" ariaLabel="讀書分鐘數" />
              <ex-button type="submit">記錄讀書時間</ex-button>
              <a routerLink="/planner" class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm hover:bg-slate-50">規劃今天</a>
            </form>
          </div>
          <ex-progress-ring [value]="weekHours / goalHours * 100" label="本週讀書進度">
            <p class="text-3xl font-bold">{{ round(weekHours / goalHours * 100) }}<span class="text-base">%</span></p><p class="text-[10px] tracking-widest text-slate-400">WEEKLY GOAL</p>
          </ex-progress-ring>
        </section>

        <!-- Subject Progress -->
        <ex-card heading="科目進度">
          <p class="mt-1 text-sm text-slate-500">每套筆記中，已有筆記的科目數。</p>
          <div class="mt-5 grid gap-5 sm:grid-cols-2">
            @for (item of store.subjectProgress; track item.cat) {
              <a [routerLink]="['/knowledge', store.slug(item.cat)]" class="block rounded-xl p-2 -m-2 hover:bg-slate-50">
                <div class="flex justify-between text-sm"><strong>{{ item.cat }}</strong><span class="text-slate-500">{{ item.covered }} / {{ item.total }} 科</span></div>
                <div class="mt-2 h-2 rounded-full bg-cyan-50" role="progressbar" [attr.aria-label]="item.cat" [attr.aria-valuenow]="item.covered" aria-valuemin="0" [attr.aria-valuemax]="item.total">
                  <div class="h-full rounded-full bg-cyan-500 transition-all" [style.width.%]="item.covered / item.total * 100"></div>
                </div>
              </a>
            }
          </div>
        </ex-card>

        <div class="grid gap-5 md:grid-cols-2">
          <!-- Today's Tasks -->
          <ex-card heading="今日任務">
            @for (task of store.todayTasks; track task) {
              <label class="flex items-center gap-3 border-b border-slate-100 py-3">
                <input type="checkbox" (change)="store.completeTask(task)" [attr.aria-label]="'完成 ' + task.text">
                <span class="flex-1">{{ task.text }}</span>
                @if (task.date && task.date < store.today) {<span class="text-xs text-amber-600">已逾期</span>}
              </label>
            } @empty {<p class="mt-4 text-sm text-slate-500">今天沒有待完成任務。</p>}
            <a routerLink="/planner" class="mt-4 inline-block text-sm text-cyan-600 hover:underline">前往讀書計畫 →</a>
          </ex-card>

          <!-- Revision Reminder -->
          <ex-card heading="今日複習">
            @for (note of store.dueNotes.slice(0, 6); track note.id) {
              <div class="flex items-center gap-3 border-b border-slate-100 py-3">
                <a [routerLink]="['/knowledge', store.slug(note.cat), note.id]" class="min-w-0 flex-1 truncate hover:text-cyan-600">{{ note.title }} <span class="text-sm text-slate-400">· {{ note.subject }}</span></a>
                <ex-button variant="secondary" (click)="store.markReviewed(note)">已複習</ex-button>
              </div>
            } @empty {<p class="mt-4 text-sm text-slate-500">今天沒有需要複習的筆記。</p>}
            @if (store.dueNotes.length > 6) {<p class="mt-3 text-sm text-slate-400">還有 {{ store.dueNotes.length - 6 }} 篇待複習</p>}
          </ex-card>
        </div>
      </div>

      <div class="space-y-5">
        <!-- Exam Countdown -->
        <section class="rounded-2xl border border-cyan-100 bg-cyan-50 p-6">
          <p class="${EYEBROW}">EXAM COUNTDOWN</p>
          @for (exam of store.data.exams; track exam.name; let first = $first) {
            <div [class]="first ? 'mt-3' : 'mt-4 border-t border-cyan-100 pt-4'">
              <p><span [class]="first ? 'text-5xl font-bold' : 'text-2xl font-bold'">{{ countdown(exam) }}</span> <span class="text-slate-500">{{ countdownUnit(exam) }}</span></p>
              <p class="mt-1 text-sm text-slate-600">{{ exam.name }} · {{ exam.date || '未設定日期' }}</p>
              @if (editingDates) {
                <ex-input class="mt-2 block" type="date" [value]="exam.date" (valueChange)="exam.date = $event; store.save()" [ariaLabel]="exam.name + '日期'" />
              }
            </div>
          }
          <div class="mt-5"><ex-button variant="secondary" (click)="editingDates = !editingDates">{{ editingDates ? '完成' : '更改日期' }}</ex-button></div>
        </section>

        <div class="grid grid-cols-2 gap-5">
          <section class="rounded-2xl border border-cyan-100 bg-cyan-50 p-5"><p class="${EYEBROW}">STREAK</p><p class="mt-2"><span class="text-2xl font-bold">{{ store.streak }}</span> 天</p><p class="text-xs text-slate-400">連續讀書</p></section>
          <section class="rounded-2xl border border-cyan-100 bg-cyan-50 p-5"><p class="${EYEBROW}">STUDY TODAY</p><p class="mt-2"><span class="text-2xl font-bold">{{ store.minutesOn(store.today) }}</span> 分鐘</p><p class="text-xs text-slate-400">今日讀書</p></section>
        </div>

        <!-- Recent Notes -->
        <ex-card heading="最近筆記">
          <div class="mt-4 space-y-3">
            @for (note of store.recentNotes; track note.id) {
              <a [routerLink]="['/knowledge', store.slug(note.cat), note.id]" class="flex items-center gap-3 rounded-xl bg-slate-50 p-4 hover:bg-cyan-50">
                <span class="min-w-0 flex-1"><strong class="block truncate text-sm">{{ note.title }}</strong><span class="text-xs text-slate-400">{{ note.subject }}{{ note.updatedAt ? ' · ' + (note.updatedAt === store.today ? '今天' : note.updatedAt) : '' }}</span></span>
                <span aria-hidden="true" class="text-slate-400">›</span>
              </a>
            } @empty {<p class="text-sm text-slate-500">開始建立你的第一篇筆記。</p>}
          </div>
        </ex-card>
      </div>
    </div>`,
})
export class DashboardPage {
  readonly store = inject(StudyStore);
  readonly goalHours = WEEKLY_GOAL_HOURS;
  minutes = '';
  editingDates = false;

  get weekHours(): number { return this.round(this.store.weekMinutes / 60); }
  round(value: number): number { return Math.round(value * 10) / 10; }

  logStudy(): void {
    const minutes = Math.round(Number(this.minutes));
    if (minutes > 0 && minutes <= 24 * 60) { this.store.logStudy(minutes); this.minutes = ''; }
  }
  countdown(exam: Exam): string {
    if (!exam.date) return '—';
    const days = daysBetween(this.store.today, exam.date);
    return days > 0 ? String(days) : days === 0 ? '今天' : '已結束';
  }
  countdownUnit(exam: Exam): string { return exam.date && daysBetween(this.store.today, exam.date) > 0 ? '天' : ''; }
}
