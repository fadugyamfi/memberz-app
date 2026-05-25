import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-expenditure-overview-widget',
  templateUrl: './expenditure-overview-widget.component.html',
  styleUrls: ['./expenditure-overview-widget.component.scss'],
  standalone: false
})
export class ExpenditureOverviewWidgetComponent {
  @Input() expenseTotalsByCurrency: Array<{ currencyCode: string; credit: number; debit: number; net: number }> = [];
}
