import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ExCard, ExPageHeader } from '../../components';

@Component({
  selector: 'app-practice-page',
  imports: [RouterLink, ExCard, ExPageHeader],
  template: `
    <ex-page-header heading="題庫首頁" />
    <ex-card class="text-slate-500">這個功能尚在規劃中。</ex-card>
    <div class="mt-4 flex flex-wrap gap-3">
      <a routerLink="/practice/essay" class="rounded-lg bg-cyan-50 px-4 py-2 text-cyan-700">申論練習</a>
      <a routerLink="/practice/wrong-answers" class="rounded-lg bg-cyan-50 px-4 py-2 text-cyan-700">錯題收藏</a>
    </div>`,
})
export class PracticePage {}
