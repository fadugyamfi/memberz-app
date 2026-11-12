import { Component } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

// Placeholder: replaced by the page's own task.
@Component({
  selector: 'app-admin-organisations',
  standalone: true,
  imports: [TranslateModule],
  template: `<div class="card"><div class="card-body">{{ 'Organisations' | translate }}</div></div>`
})
export class AdminOrganisationsComponent {}
