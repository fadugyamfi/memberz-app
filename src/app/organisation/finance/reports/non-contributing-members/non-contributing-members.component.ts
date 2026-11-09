import { Component, OnInit } from '@angular/core';
import { FinanceReportingService } from '../../../../shared/services/api/finance-reporting.services';
import { Subscription } from 'rxjs';
import { SelectYearControlComponent } from '../../../../shared/components/forms/select-year-control/select-year-control.component';
import { FormsModule } from '@angular/forms';

import { LoadingRotateDashedComponent } from '../../../../shared/components/forms/loading-rotate-dashed/loading-rotate-dashed.component';
import { NoDataAvailableComponent } from '../../../../shared/components/forms/no-data-available/no-data-available.component';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ExcelService } from '../../../../shared/services/excel.service';

@Component({
    selector: 'app-non-contributing-members',
    templateUrl: './non-contributing-members.component.html',
    styleUrls: ['./non-contributing-members.component.scss'],
    imports: [SelectYearControlComponent, FormsModule, LoadingRotateDashedComponent, NoDataAvailableComponent, TranslateModule]
})
export class NonContributingMembersComponent implements OnInit {

  public reportData: any = [];
  public subscriptions: Subscription[] = [];
  public yearValue: number = new Date().getFullYear();
  public showData = false;

  constructor(
    public reportingService: FinanceReportingService,
    public excelService: ExcelService,
    private translate: TranslateService
  ) { }

  ngOnInit(): void {
    this.fetchReportData(new Date().getFullYear());
  }

  fetchReportData(value : number){
    this.showData = false;
    this.yearValue = value ? value : new Date().getFullYear();
    const sub = this.reportingService.getNonContributingMembers(this.yearValue).subscribe({
      next: (data: any) => {
        this.showData = true;
        this.reportData = data;
      }
    });

    this.subscriptions.push(sub);
  }

  hasDataAvailable() {
    return this.reportData && this.reportData.length > 0;
  }

  exportToExcel(): void {
    const t = (key: string) => this.translate.instant(key);
    const rows = this.reportData.map((r: any) => ({
      [t('Name')]: r.full_name,
      [t('Mobile Number')]: r.mobile_number,
      [t('Email')]: r.email,
      [t('Membership Category')]: r.membership_category,
    }));
    this.excelService.generateExcel(rows, `non_contributing_members_${this.yearValue}`);
  }

  ngOnDestroy() {
    this.subscriptions.forEach((sub) => sub.unsubscribe());
  }

}
