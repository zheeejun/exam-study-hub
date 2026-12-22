import { Component } from '@angular/core';
import { Routes } from '@angular/router';

@Component({ selector: 'app-route-marker', template: '' })
export class RouteMarker {}

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', component: RouteMarker, data: { page: '總覽' } },
  { path: 'knowledge', component: RouteMarker, data: { page: '知識筆記' } },
  { path: 'knowledge/:category/:noteId', component: RouteMarker, data: { page: '知識筆記' } },
  { path: 'knowledge/:category', component: RouteMarker, data: { page: '知識筆記' } },
  { path: 'practice', component: RouteMarker, data: { page: '題庫首頁' } },
  { path: 'practice/questions/:id', component: RouteMarker, data: { page: '題目詳情' } },
  { path: 'practice/essay', component: RouteMarker, data: { page: '申論練習' } },
  { path: 'practice/wrong-answers', component: RouteMarker, data: { page: '錯題收藏' } },
  { path: 'revision', component: RouteMarker, data: { page: '複習中心' } },
  { path: 'planner', component: RouteMarker, data: { page: '讀書計畫' } },
  { path: 'analytics', component: RouteMarker, data: { page: '學習分析' } },
  { path: 'settings', component: RouteMarker, data: { page: '系統設定' } },
  { path: '**', component: RouteMarker, data: { page: '找不到頁面' } },
];
