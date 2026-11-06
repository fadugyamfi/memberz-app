import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';

type HubReport = { path: string; title: string; description: string; icon: string };
type HubGroup = { title: string; reports: HubReport[] };

@Component({
  selector: 'app-reports-hub',
  templateUrl: './reports-hub.component.html',
  styleUrls: ['./reports-hub.component.scss'],
  imports: [RouterLink, TranslateModule]
})
export class ReportsHubComponent {

  public groups: HubGroup[] = [
    {
      title: 'Income Reports',
      reports: [
        { path: 'income-summary', title: 'Income Summary', description: 'Income by source and payment type for a date range', icon: 'fa-list-alt' },
        { path: 'yearly-summary', title: 'Yearly Summary', description: 'Month-by-month income for a year', icon: 'fa-calendar' },
        { path: 'contributors-by-type', title: 'Contributor Summary', description: 'Who contributed to an income source', icon: 'fa-users' },
      ]
    },
    {
      title: 'Expense Reports',
      reports: [
        { path: 'expense-ledger', title: 'Expense Ledger', description: 'Every expense transaction, grouped by type', icon: 'fa-book' },
        { path: 'expense-requests', title: 'Request Analysis', description: 'Requested, approved, rejected and posted requests', icon: 'fa-check-square-o' },
      ]
    },
    {
      title: 'Member Reports',
      reports: [
        { path: 'top-contributors', title: 'Top Contributors', description: 'Highest givers for a year', icon: 'fa-trophy' },
        { path: 'non-contributing-members', title: 'Non Contributors', description: 'Members with no contributions in a year', icon: 'fa-user-times' },
        { path: 'dues-arrears', title: 'Dues Arrears', description: 'Who is behind on fixed dues, and by how much', icon: 'fa-exclamation-circle' },
        { path: 'member-statement', title: 'Member Statement', description: 'Printable yearly giving statement for one member', icon: 'fa-file-text-o' },
      ]
    },
    {
      title: 'Accounts & Overview',
      reports: [
        { path: 'income-and-expenditure', title: 'Income & Expense', description: 'Income against expenditure by month or year', icon: 'fa-balance-scale' },
        { path: 'account-statement', title: 'Account Statement', description: 'Cash book with opening and closing balances', icon: 'fa-university' },
      ]
    }
  ];
}
