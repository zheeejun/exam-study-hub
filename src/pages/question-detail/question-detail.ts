import { Component, input } from '@angular/core';
import { ExCard, ExPageHeader } from '../../components';

@Component({
  selector: 'app-question-detail-page',
  imports: [ExCard, ExPageHeader],
  template: `
    <ex-page-header heading="題目詳情" [subtitle]="'題目編號：' + id()" />
    <ex-card class="text-slate-500">這個功能尚在規劃中。</ex-card>`,
})
export class QuestionDetailPage {
  readonly id = input.required<string>(); // from route param :id
}
