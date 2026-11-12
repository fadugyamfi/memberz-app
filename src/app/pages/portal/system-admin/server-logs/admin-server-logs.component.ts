import { Component, OnInit } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { AdminActivityLogService } from '../../../../shared/services/api/admin-activity-log.service';

@Component({
  selector: 'app-admin-server-logs',
  standalone: true,
  imports: [TranslateModule],
  template: `
<div class="card">
  <div class="card-header pb-0"><h5>{{ 'Server Logs' | translate }}</h5></div>
  <div class="card-body">
    <p class="text-muted">
      {{ 'Opens the server log viewer in a new tab. The link works once and expires after 5 minutes. Log files can be read and downloaded, not deleted.' | translate }}
    </p>
    @if (failed) {
      <div class="alert alert-danger d-flex justify-content-between align-items-center">
        <span>{{ 'Could not create a log viewer link.' | translate }}</span>
        <button type="button" class="btn btn-sm btn-outline-danger" (click)="fetchLink()">{{ 'Retry' | translate }}</button>
      </div>
    } @else if (!url) {
      <i class="fa fa-spinner fa-spin fa-lg text-muted"></i>
    } @else {
      <a class="btn btn-primary" [href]="url" target="_blank" rel="noopener" (click)="renewLink()">{{ 'Open server logs' | translate }}</a>
    }
  </div>
</div>`
})
export class AdminServerLogsComponent implements OnInit {
  public url: string | null = null;
  public failed = false;

  constructor(public adminActivityLogService: AdminActivityLogService) { }

  ngOnInit(): void {
    this.fetchLink();
  }

  fetchLink() {
    this.url = null;
    this.failed = false;

    this.adminActivityLogService.serverLogsLink().subscribe({
      next: (res: any) => this.url = res.url,
      error: () => this.failed = true
    });
  }

  // The link that was just clicked is now spent. Clearing url first stops a quick double click reusing it.
  // A plain anchor (not window.open after an async call) keeps popup blockers out of the way.
  renewLink() {
    setTimeout(() => this.fetchLink());
  }
}
