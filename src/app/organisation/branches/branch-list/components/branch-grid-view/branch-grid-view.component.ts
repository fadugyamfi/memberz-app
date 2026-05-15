import { Component, EventEmitter, Input, Output } from '@angular/core';
import { OrganisationBranch } from '../../../../../shared/model/api/organisation-branch';
import { BranchCardComponent } from '../branch-card/branch-card.component';

@Component({
  selector: 'app-branch-grid-view',
  templateUrl: './branch-grid-view.component.html',
  styleUrl: './branch-grid-view.component.scss',
  imports: [BranchCardComponent]
})
export class BranchGridViewComponent {
  @Input() public branches: OrganisationBranch[] = [];
  @Input() public rowOffset = 1;

  @Output() public edit = new EventEmitter<OrganisationBranch>();
  @Output() public delete = new EventEmitter<OrganisationBranch>();

  onEdit(branch: OrganisationBranch) {
    this.edit.emit(branch);
  }

  onDelete(branch: OrganisationBranch) {
    this.delete.emit(branch);
  }
}
