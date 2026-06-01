import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardComponent } from './dashboard/dashboard.component';
import { FinanceRoutingModule } from './finance-routing.module';
import { IncomeComponent } from './income/income.component';
import { ReceiptsComponent } from './settings/receipts/receipts.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { IncomeSourcesComponent } from './settings/income-sources/income-sources.component';
import { IncomeEditorComponent } from './income/income-editor/income-editor.component';
import { IncomeSummaryComponent } from './reports/income-summary/income-summary.component';
import { IncomeAndExpenditureReportComponent } from './reports/income-and-expenditure-report/income-and-expenditure-report.component';
import { TopContributorsComponent } from './reports/top-contributors/top-contributors.component';
import { NonContributingMembersComponent } from './reports/non-contributing-members/non-contributing-members.component';
import { YearlySummaryReportComponent } from './reports/yearly-summary-report/yearly-summary-report.component';
import { ContributorsByTypeComponent } from './reports/contributors-by-type/contributors-by-type.component';
import { ExpenseTypesComponent } from './settings/expense-types/expense-types.component';
import { ExpenseAccountsComponent } from './settings/expense-accounts/expense-accounts.component';

@NgModule({
    imports: [
        CommonModule,
        FinanceRoutingModule,
        SharedModule,
        DashboardComponent,
        IncomeComponent,
        ReceiptsComponent,
        IncomeSourcesComponent,
        ExpenseTypesComponent,
        ExpenseAccountsComponent,
        IncomeEditorComponent,
        IncomeSummaryComponent,
        IncomeAndExpenditureReportComponent,
        TopContributorsComponent,
        NonContributingMembersComponent,
        YearlySummaryReportComponent,
        ContributorsByTypeComponent
    ],
})
export class FinanceModule { }
