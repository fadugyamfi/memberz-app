import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ExpensesRoutingModule } from './expenses-routing.module';
import { ExpenseRequestsComponent } from './expense-requests/expense-requests.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { ExpenditureComponent } from './expenditure/expenditure.component';
import { ExpenditureOverviewWidgetComponent } from './expenditure/expenditure-overview-widget/expenditure-overview-widget.component';
import { ExpenditureSearchModalComponent } from './expenditure/expenditure-search-modal/expenditure-search-modal.component';
import { ExpenditureDepositModalComponent } from './expenditure/expenditure-deposit-modal/expenditure-deposit-modal.component';
import { ExpenditureExpenseModalComponent } from './expenditure/expenditure-expense-modal/expenditure-expense-modal.component';
import { ExpenditureTransferModalComponent } from './expenditure/expenditure-transfer-modal/expenditure-transfer-modal.component';
import { RequestReviewModalComponent } from './expense-requests/request-review-modal/request-review-modal.component';
import { RequestEditorModalComponent } from './expense-requests/request-editor-modal/request-editor-modal.component';


@NgModule({
  declarations: [
    ExpenseRequestsComponent,
    ExpenditureComponent,
    ExpenditureOverviewWidgetComponent,
    ExpenditureSearchModalComponent,
    ExpenditureDepositModalComponent,
    ExpenditureExpenseModalComponent,
    ExpenditureTransferModalComponent,
    RequestReviewModalComponent,
    RequestEditorModalComponent
  ],
  imports: [
    CommonModule,
    ExpensesRoutingModule,
    SharedModule
  ]
})
export class ExpensesModule { }
