import { Component, Input, Output, EventEmitter } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableColumn } from './profiles.component';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-column-selector-modal',
  standalone: true,
  template: `
  <div class="modal-header">
    <h5 class="modal-title">Select Columns</h5>
    <button type="button" class="btn-close" aria-label="Close" (click)="activeModal.dismiss('close')"></button>
  </div>
  <div class="modal-body">
    <div class="d-flex justify-content-between align-items-center mb-2">
      <div>
        <button type="button" class="btn btn-xs btn-outline-primary me-2" (click)="selectAll()">
            {{ 'SSelect All' | translate }}
        </button>
        <button type="button" class="btn btn-xs btn-outline-secondary" (click)="deselectAll()">
            {{ 'Deselect All' | translate }}
        </button>
      </div>
      <small class="text-muted">
        {{ 'Drag to reorder (coming soon)' | translate }}
      </small>
    </div>
    <div class="list-group column-selector-list">
      <label *ngFor="let col of availableColumns; trackBy: trackByField" class="list-group-item d-flex justify-content-between align-items-center py-2">
        <span>{{ col.header }}</span>
        <input type="checkbox" class="form-check-input m-0" [checked]="isSelected(col)" (change)="toggle(col)" />
      </label>
    </div>
    <div *ngIf="selected.length === 0" class="alert alert-warning mt-3 mb-0 py-2">
        {{ 'No columns selected. Please choose at least one.' | translate }}
    </div>
  </div>
  <div class="modal-footer">
    <button type="button" class="btn btn-outline-secondary" (click)="activeModal.dismiss('cancel')">
        {{ 'Cancel' | translate }}
    </button>
    <button type="button" class="btn btn-primary" [disabled]="selected.length === 0" (click)="save()">
        {{ 'Apply' | translate }}
    </button>
  </div>
  `,
  styles: [`
    .column-selector-list { max-height: 50vh; overflow-y: auto; }
    .column-selector-list label { cursor: pointer; }
    .form-check-input { --bs-border-color: #cdcdcd; }
  `],
  imports: [NgFor, NgIf, FormsModule, TranslateModule]
})
export class ColumnSelectorModalComponent<T = any> {
  /** All possible columns */
  @Input() availableColumns: TableColumn<T>[] = [];
  /** Currently selected columns */
  @Input() selectedColumns: TableColumn<T>[] = [];

  @Output() saveSelection = new EventEmitter<TableColumn<T>[]>();

  selected: TableColumn<T>[] = [];

  constructor(public activeModal: NgbActiveModal) {}

  ngOnInit() {
    // Clone to avoid mutating input reference
    this.selected = [...this.selectedColumns];
  }

  trackByField(_index: number, col: TableColumn<T>) {
    return typeof col.field === 'string' ? col.field : col.header;
  }

  isSelected(col: TableColumn<T>) {
    return this.selected.some(c => c.header === col.header && c.field === col.field);
  }

  toggle(col: TableColumn<T>) {
    if (this.isSelected(col)) {
      this.selected = this.selected.filter(c => !(c.header === col.header && c.field === c.field));
    } else {
      this.selected.push(col);
    }
  }

  selectAll() {
    this.selected = [...this.availableColumns];
  }

  deselectAll() {
    this.selected = [];
  }

  save() {
    this.saveSelection.emit(this.selected);
    this.activeModal.close(this.selected);
  }
}
