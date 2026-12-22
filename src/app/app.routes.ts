import { Routes } from '@angular/router';
import { AnalyticsPage } from '../pages/analytics/analytics';
import { DashboardPage } from '../pages/dashboard/dashboard';
import { EssayPage } from '../pages/essay/essay';
import { KnowledgePage } from '../pages/knowledge/knowledge';
import { NotFoundPage } from '../pages/not-found/not-found';
import { PlannerPage } from '../pages/planner/planner';
import { PracticePage } from '../pages/practice/practice';
import { QuestionDetailPage } from '../pages/question-detail/question-detail';
import { RevisionPage } from '../pages/revision/revision';
import { SettingsPage } from '../pages/settings/settings';
import { WrongAnswersPage } from '../pages/wrong-answers/wrong-answers';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', component: DashboardPage, title: '總覽' },
  { path: 'knowledge', component: KnowledgePage, title: '知識筆記' },
  { path: 'knowledge/:category/:noteId', component: KnowledgePage, title: '知識筆記' },
  { path: 'knowledge/:category', component: KnowledgePage, title: '知識筆記' },
  { path: 'practice', component: PracticePage, title: '題庫首頁' },
  { path: 'practice/questions/:id', component: QuestionDetailPage, title: '題目詳情' },
  { path: 'practice/essay', component: EssayPage, title: '申論練習' },
  { path: 'practice/wrong-answers', component: WrongAnswersPage, title: '錯題收藏' },
  { path: 'revision', component: RevisionPage, title: '複習中心' },
  { path: 'planner', component: PlannerPage, title: '讀書計畫' },
  { path: 'analytics', component: AnalyticsPage, title: '學習分析' },
  { path: 'settings', component: SettingsPage, title: '系統設定' },
  { path: '**', component: NotFoundPage, title: '找不到頁面' },
];
