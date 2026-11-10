import { Component } from '@angular/core';
import { AsyncPipe, TitleCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { catchError, map, Observable, of } from 'rxjs';
import { UserActivity } from '../../../shared/model/api/user-activity';
import { UserActivityService } from '../../../shared/services/api/user-activities.service';
import { LoadingRotateDashedComponent } from '../../../shared/components/forms/loading-rotate-dashed/loading-rotate-dashed.component';

@Component({
  selector: 'app-dashboard-recent-activity',
  imports: [AsyncPipe, TitleCasePipe, RouterLink, TranslateModule, LoadingRotateDashedComponent],
  styles: [`
    .notifiaction-media h6 {
      font-size: 0.9rem;
    }
    .notifiaction-media h6 span {
      position: relative;
      padding-top: 0px;
    }
  `],
  template: `
<div class="card">
  <div class="card-header d-flex justify-content-between align-items-center">
    <h5 class="mb-0">{{ 'Recent Activity' | translate }}</h5>
    <a [routerLink]="['/organisation/settings/user-activities']" class="fw-semibold small">{{ 'More' | translate }}</a>
  </div>
  <div class="card-body notifiaction-media">
    @if (activities$ | async; as activities) {
      @for (a of activities; track a.id) {
        <div class="media d-flex">
          <div class="media-body flex-grow-1">
            <div class="circle-left"></div>
            <h6 class="d-flex justify-content-between gap-2">
              <span class="text-body">{{ a.description }}</span>
              <small class="text-muted text-nowrap">{{ a.timeAgo() }}</small>
            </h6>
            <p class="small text-muted mb-0" style="padding-left: 30px">
              {{ a.causer?.member?.name() }} · {{ a.log_name.replace('_', ' ') | titlecase }}
            </p>
          </div>
        </div>
      } @empty {
        <p class="text-center text-muted mb-0">{{ 'No recent activity' | translate }}</p>
      }
    } @else {
      <app-loading-rotate-dashed></app-loading-rotate-dashed>
    }
  </div>
</div>`
})
export class RecentActivityComponent {
  public activities$: Observable<UserActivity[]>;

  constructor(service: UserActivityService) {
    // get() rather than search(): search() overwrites the shared service's `results`,
    // which the User Activities page reads.
    this.activities$ = service.get('/activity_logs/search', {
      contain: 'causer.member', page: 1, limit: 3, sort: 'created_at:desc'
    }).pipe(
      map((res: any) => res.data.map((d: any) => new UserActivity(d))),
      catchError(() => of([]))
    );
  }
}
