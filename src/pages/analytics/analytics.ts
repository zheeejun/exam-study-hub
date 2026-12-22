import { Component } from '@angular/core';
import { ExCard, ExPageHeader } from '../../components';

@Component({
  selector: 'app-analytics-page',
  imports: [ExCard, ExPageHeader],
  template: `<ex-page-header heading="學習分析" /><ex-card class="text-slate-500">這個功能尚在規劃中。</ex-card>`,
})
export class AnalyticsPage {}
