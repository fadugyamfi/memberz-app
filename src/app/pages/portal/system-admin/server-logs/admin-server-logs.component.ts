import { Component } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

// Placeholder: replaced by the page's own task.
@Component({
  selector: 'app-admin-server-logs',
  standalone: true,
  imports: [TranslateModule],
  template: `<div class="card"><div class="card-body">{{ 'Server Logs' | translate }}</div></div>`
})
export class AdminServerLogsComponent {}
