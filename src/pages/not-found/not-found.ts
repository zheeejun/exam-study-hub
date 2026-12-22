import { Component } from '@angular/core';
import { ExCard, ExPageHeader } from '../../components';

@Component({
  selector: 'app-not-found-page',
  imports: [ExCard, ExPageHeader],
  template: `<ex-page-header heading="找不到頁面" /><ex-card class="text-slate-500">此網址不存在。</ex-card>`,
})
export class NotFoundPage {}
