import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({ selector: 'app-root', imports: [RouterLink, RouterLinkActive, RouterOutlet], templateUrl: './app.html' })
export class App {
  readonly pages = [{ label: '總覽', path: '/dashboard' }, { label: '知識筆記', path: '/knowledge' }, { label: '讀書計畫', path: '/planner' }, { label: '題庫練習', path: '/practice' }, { label: '複習中心', path: '/revision' }, { label: '學習分析', path: '/analytics' }, { label: '系統設定', path: '/settings' }];
}
