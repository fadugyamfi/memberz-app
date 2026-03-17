import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';

export interface ContributionListFilterOptions {
  available_years: number[];
  payment_types: Array<{ id: number; name: string }>;
  currencies: Array<{ id: number; currency_code: string }>;
}

export interface ContributionFilterOptions {
  contribution_type_id?: number | string;
  currency_id?: number | string;
  year?: number | string;
}

@Component({
  selector: 'app-contributions-filter-bar',
  templateUrl: './contributions-filter-bar.component.html',
  styleUrls: ['./contributions-filter-bar.component.scss'],
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, TranslateModule]
})
export class ContributionsFilterBarComponent implements OnInit {
  @Input() filterOptions: ContributionListFilterOptions = {
    available_years: [],
    payment_types: [],
    currencies: []
  };

  @Output() filterChange = new EventEmitter<ContributionFilterOptions>();
  @Output() clearFilters = new EventEmitter<void>();

  public filterForm: UntypedFormGroup = new UntypedFormGroup({});

  ngOnInit(): void {
    this.setupFilterForm();
  }

  setupFilterForm(): void {
    this.filterForm = new UntypedFormGroup({
      contribution_type_id: new UntypedFormControl(''),
      currency_id: new UntypedFormControl(''),
      year: new UntypedFormControl('')
    });

    // Emit filter changes when form values change
    this.filterForm.valueChanges.subscribe(() => {
      this.onFilterChange();
    });
  }

  onFilterChange(): void {
    const filterValues = this.filterForm.value;
    const cleanedValues: ContributionFilterOptions = {};

    // Only add non-empty values
    if (filterValues.contribution_type_id) {
      cleanedValues.contribution_type_id = filterValues.contribution_type_id;
    }
    if (filterValues.currency_id) {
      cleanedValues.currency_id = filterValues.currency_id;
    }
    if (filterValues.year) {
      cleanedValues.year = filterValues.year;
    }

    this.filterChange.emit(cleanedValues);
  }

  onClearFilters(): void {
    this.filterForm.reset();
    this.clearFilters.emit();
  }
}
