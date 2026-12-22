import { Component, inject } from '@angular/core';
import { ExButton, ExCard, ExInput, ExPageHeader } from '../../components';
import { StudyStore, Task } from '../../app/study-store';

@Component({
  selector: 'app-planner-page',
  imports: [ExButton, ExCard, ExInput, ExPageHeader],
  template: `
    <ex-page-header eyebrow="PLANNER" heading="讀書計畫" subtitle="記下每一個小目標，一步一步前進。" />
    <ex-card>
      <form class="flex gap-3" (submit)="$event.preventDefault(); addTask()">
        <ex-input class="min-w-0 flex-1" [(value)]="taskText" placeholder="新增讀書任務" ariaLabel="讀書任務" />
        <ex-input type="date" [(value)]="taskDate" ariaLabel="任務日期" />
        <ex-button type="submit">新增</ex-button>
      </form>
      @for (task of store.data.tasks; track task) {
        <div class="flex items-center gap-3 border-b border-slate-100 py-3">
          <input type="checkbox" [checked]="task.done" (change)="toggle(task)" [attr.aria-label]="task.text">
          <span class="flex-1" [class.line-through]="task.done">{{ task.text }}</span>
          @if (task.date) {<span class="text-xs text-slate-400">{{ task.date }}</span>}
          <ex-button variant="secondary" (click)="store.deleteTask(task)">刪除</ex-button>
        </div>
      } @empty {<p class="mt-4 text-sm text-slate-500">目前沒有任務。</p>}
    </ex-card>`,
})
export class PlannerPage {
  readonly store = inject(StudyStore);
  taskText = '';
  taskDate = this.store.today;
  addTask(): void { const text = this.taskText.trim(); if (text) { this.store.addTask(text, this.taskDate || this.store.today); this.taskText = ''; } }
  toggle(task: Task): void { task.done = !task.done; this.store.save(); }
}
