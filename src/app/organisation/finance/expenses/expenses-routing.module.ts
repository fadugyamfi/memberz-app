import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ExpenseRequestsComponent } from './expense-requests/expense-requests.component';
import { ExpenditureComponent } from './expenditure/expenditure.component';

const routes: Routes = [
  {
    path: '',
    component: ExpenditureComponent,
    data: {
      title: 'Expenditure',
      breadcrumb: 'Expenditure'
    }
  },
  {
    path: 'requests',
    component: ExpenseRequestsComponent,
    data: {
      title: 'Expense Requests',
      breadcrumb: 'Expense Requests'
    }
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ExpensesRoutingModule { }
