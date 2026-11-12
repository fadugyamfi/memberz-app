import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../services/api/auth.service';
import { EventsService } from '../services/events.service';
import { environment } from '../../../environments/environment';

/**
 * Convenience only: it hides the admin area from people who can't use it.
 * The API enforces the same rules (system-admin middleware), so don't add other client-side "security".
 */
@Injectable({
  providedIn: 'root'
})
export class SystemAdminGuard {

  constructor(
    public authService: AuthService,
    public router: Router,
    public events: EventsService
  ) { }

  canActivate(): boolean {
    const user = this.authService.userData;

    if (!user?.isSystemAdmin()) {
      this.router.navigate(['/portal/home']);
      return false;
    }

    // Dev builds point at a local API, which skips the 2FA rule (api hasAdminTwoFactor).
    if (environment.production && !user.isTwoFactorAuthEnabled()) {
      this.events.trigger('toast', {
        title: 'Two-factor authentication required',
        msg: 'Enable two-factor authentication to use System Admin.',
        type: 'warning'
      });
      this.router.navigate(['/portal/profile']);
      return false;
    }

    return true;
  }
}
