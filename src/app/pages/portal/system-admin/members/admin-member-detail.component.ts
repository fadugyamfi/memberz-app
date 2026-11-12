import { Component } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

// Placeholder: replaced by the page's own task.
@Component({
  selector: 'app-admin-member-detail',
  standalone: true,
  imports: [TranslateModule],
  template: `<div class="card"><div class="card-body">{{ 'Member' | translate }}</div></div>`
})
export class AdminMemberDetailComponent {}
