import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';






const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./reports-hub/reports-hub.component').then(m => m.ReportsHubComponent),
    data: { title: 'Report Hub', breadcrumb: 'Report Hub' }
  },
  {
    path: 'income-summary',
    loadComponent: () => import('./income-summary/income-summary.component').then(m => m.IncomeSummaryComponent),
    data: {
      title: 'Income Summary',
      breadcrumb: 'Income Summary'
    }
  },
  {
    path: 'income-and-expenditure',
    loadComponent: () => import('./income-and-expenditure-report/income-and-expenditure-report.component').then(m => m.IncomeAndExpenditureReportComponent),
    data: {
      title: 'Income & Expense',
      breadcrumb: 'Income & Expense'
    }
  },
  {
    path: 'yearly-summary',
    loadComponent: () => import('./yearly-summary-report/yearly-summary-report.component').then(m => m.YearlySummaryReportComponent),
    data: {
      title: 'Yearly Summary',
      breadcrumb: 'Yearly Summary'
    }
  },
  {
    path: 'top-contributors',
    loadComponent: () => import('./top-contributors/top-contributors.component').then(m => m.TopContributorsComponent),
    data: {
      title: 'Top Contributors',
      breadcrumb: 'Top Contributors'
    }
  },
  {
    path: 'non-contributing-members',
    loadComponent: () => import('./non-contributing-members/non-contributing-members.component').then(m => m.NonContributingMembersComponent),
    data: {
      title: 'Non Contributing Members',
      breadcrumb: 'Non Contributing Members'
    }
  },
  {
    path: 'contributors-by-type',
    loadComponent: () => import('./contributors-by-type/contributors-by-type.component').then(m => m.ContributorsByTypeComponent),
    data: {
      title: 'Contributors By Type',
      breadcrumb: 'Contributors By Type'
    }
  },
  {
    path: 'expense-requests',
    loadComponent: () => import('./expense-requests-report/expense-requests-report.component').then(m => m.ExpenseRequestsReportComponent),
    data: { title: 'Request Analysis', breadcrumb: 'Request Analysis' }
  },
  {
    path: 'expense-ledger',
    loadComponent: () => import('./expense-ledger/expense-ledger.component').then(m => m.ExpenseLedgerComponent),
    data: { title: 'Expense Ledger', breadcrumb: 'Expense Ledger' }
  },
  {
    path: 'dues-arrears',
    loadComponent: () => import('./dues-arrears/dues-arrears.component').then(m => m.DuesArrearsComponent),
    data: { title: 'Dues Arrears', breadcrumb: 'Dues Arrears' }
  },
  {
    path: 'member-statement',
    loadComponent: () => import('./member-statement/member-statement.component').then(m => m.MemberStatementComponent),
    data: { title: 'Member Statement', breadcrumb: 'Member Statement' }
  },
  {
    path: 'account-statement',
    loadComponent: () => import('./account-statement/account-statement.component').then(m => m.AccountStatementComponent),
    data: { title: 'Account Statement', breadcrumb: 'Account Statement' }
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ReportsRoutingModule { }
