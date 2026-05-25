import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';



const routes: Routes = [
  {
    path: 'receipts',
    loadComponent: () => import('./receipts/receipts.component').then(m => m.ReceiptsComponent),
    data: {
      title: 'Receipts',
      breadcrumb: 'Receipts'
    }
  },
  {
    path: 'income-sources',
    loadComponent: () => import('./income-sources/income-sources.component').then(m => m.IncomeSourcesComponent),
    data: {
      title: 'Income Sources',
      breadcrumb: 'Income Sources'
    }
  },
  {
    path: 'expense-types',
    loadComponent: () => import('./expense-types/expense-types.component').then(m => m.ExpenseTypesComponent),
    data: {
      title: 'Expense Types',
      breadcrumb: 'Expense Types'
    }
  },
  {
    path: 'expense-accounts',
    loadComponent: () => import('./expense-accounts/expense-accounts.component').then(m => m.ExpenseAccountsComponent),
    data: {
      title: 'Expense Accounts',
      breadcrumb: 'Expense Accounts'
    }
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class SettingsRoutingModule { }
