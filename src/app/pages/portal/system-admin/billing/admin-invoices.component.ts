import { Component } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

// Placeholder: replaced by the page's own task.
@Component({
  selector: 'app-admin-invoices',
  standalone: true,
  imports: [TranslateModule],
  template: `<div class="card"><div class="card-body">{{ 'Billing' | translate }}</div></div>`
})
export class AdminInvoicesComponent {}
