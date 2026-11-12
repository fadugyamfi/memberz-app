import { Component } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from '../../services/api/auth.service';

@Component({
  selector: 'app-impersonation-banner',
  standalone: true,
  imports: [TranslateModule],
  template: `
@if (authService.isImpersonating()) {
  <div class="alert alert-warning d-flex align-items-center gap-2 mb-3 rounded-0" role="status">
    <i class="fa fa-user-secret"></i>
    <span class="flex-grow-1">
      {{ 'Support session' | translate }}: {{ 'signed in as' | translate }}
      <strong>{{ authService.storage.get('impersonating')?.name }}</strong>
    </span>
    <button type="button" class="btn btn-sm btn-dark" (click)="authService.stopImpersonating()">
      {{ 'Return to admin' | translate }}
    </button>
  </div>
}`
})
export class ImpersonationBannerComponent {
  constructor(public authService: AuthService) { }
}
