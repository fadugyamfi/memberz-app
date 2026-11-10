import { Component, input } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import moment from 'moment';
import { catchError, Observable, of } from 'rxjs';
import { OrganisationEvent } from '../../model/api/organisation-event';
import { OrganisationEventService } from '../../services/api/organisation-event.service';
import { AdminHasPermissionDirective } from '../../directives/admin-has-permission.directive';
import { FeatherIconsComponent } from '../feather-icons/feather-icons.component';
import { LoadingRotateDashedComponent } from '../forms/loading-rotate-dashed/loading-rotate-dashed.component';

@Component({
  selector: 'app-upcoming-events',
  imports: [AsyncPipe, RouterLink, TranslateModule, AdminHasPermissionDirective, FeatherIconsComponent, LoadingRotateDashedComponent],
  template: `
<div class="card">
  <div class="card-header d-flex justify-content-between align-items-center">
    <h5 class="mb-0">{{ 'Upcoming Events' | translate }}</h5>
    <a [routerLink]="['/organisation/events/calendar']" class="fw-semibold small">{{ 'Calendar' | translate }}</a>
  </div>
  <div class="card-body">
    @if (events$ | async; as events) {
      @if (events.length) {
        <div class="upcoming-event">
          @for (e of events; track e.id) {
            <div class="upcoming-innner d-flex">
              <div class="left bg-primary text-white flex-shrink-0 me-3">
                <app-feather-icons [icon]="'calendar'"></app-feather-icons>
              </div>
              <div class="flex-grow-1" style="min-width: 0">
                <p class="mb-0 d-flex justify-content-between gap-2">
                  <span class="text-muted">{{ e.dates }} · {{ e.times }}</span>
                  <span class="fw-semibold text-primary text-nowrap">{{ fromNow(e.start_dt) }}</span>
                </p>
                <h6 class="text-truncate">{{ e.event_name }}</h6>
                @if (e.venue) { <p class="mb-0 text-muted">{{ e.venue }}</p> }
              </div>
            </div>
          }
        </div>
      } @else {
        <div class="text-center py-4">
          <h6 class="mb-2">{{ 'No upcoming events scheduled' | translate }}</h6>
          <a [routerLink]="['/organisation/events/list']" adminHasPermission="events:manage:add" class="btn btn-sm btn-outline-primary">
            <i class="fa fa-plus"></i> {{ 'Create event' | translate }}
          </a>
        </div>
      }
    } @else {
      <app-loading-rotate-dashed></app-loading-rotate-dashed>
    }
  </div>
</div>`
})
export class UpcomingEventsComponent {
  readonly limit = input(4);
  public events$: Observable<OrganisationEvent[]>;

  constructor(eventService: OrganisationEventService) {
    // limit is a static input per usage; read lazily on first subscribe.
    this.events$ = new Observable<OrganisationEvent[]>(sub =>
      eventService.getAll({
        page: 1, limit: this.limit(), sort: 'start_dt:asc',
        start_dt_gt: moment().utc().format('YYYY-MM-DD HH:00')
      }).pipe(catchError(() => of([] as OrganisationEvent[]))).subscribe(sub)
    );
  }

  fromNow(dt: string) { return moment.utc(dt).fromNow(); }
}
