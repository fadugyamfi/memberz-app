import { Component, OnInit } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { ExpenseAccountService } from '../../../services/api/expense-account.service';
import { ExpenseAccount } from '../../../model/api/expense-account';
import { LoadingRotateDashedComponent } from '../../forms/loading-rotate-dashed/loading-rotate-dashed.component';
import { NoDataAvailableComponent } from '../../forms/no-data-available/no-data-available.component';

@Component({
  selector: 'app-finance-account-balances',
  templateUrl: './finance-account-balances.component.html',
  styleUrls: ['./finance-account-balances.component.scss'],
  imports: [CurrencyPipe, RouterLink, TranslateModule, LoadingRotateDashedComponent, NoDataAvailableComponent]
})
export class FinanceAccountBalancesComponent implements OnInit {

  public accounts: ExpenseAccount[] = [];
  public totals: { code: string; total: number }[] = [];
  public loading = true;

  constructor(private accountService: ExpenseAccountService) { }

  ngOnInit(): void {
    this.accountService.getAll({ sort: 'name:asc', contain: 'currency' }).subscribe({
      next: accounts => {
        this.accounts = accounts;

        // Never add across currencies: one total per currency code.
        const byCode = new Map<string, number>();
        for (const a of accounts) {
          const code = a.currency?.currency_code ?? '';
          byCode.set(code, (byCode.get(code) ?? 0) + (Number(a.balance) || 0));
        }
        this.totals = Array.from(byCode, ([code, total]) => ({ code, total }));
        this.loading = false;
      },
      error: () => this.loading = false
    });
  }
}
