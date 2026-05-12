import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { Organisation } from '../../../../../shared/model/api/organisation';
import { OrganisationService } from '../../../../../shared/services/api/organisation.service';
import { TranslateModule } from '@ngx-translate/core';
import { AvatarModule } from 'ngx-avatars';

@Component({
  selector: 'app-branch-organisation-selector',
  templateUrl: './branch-organisation-selector.component.html',
  styleUrl: './branch-organisation-selector.component.scss',
  imports: [ReactiveFormsModule, TranslateModule, AvatarModule]
})
export class BranchOrganisationSelectorComponent implements OnInit {
  @Input() public selectedOrganisationId: number | null = null;
  @Output() public selected = new EventEmitter<Organisation>();

  public searchControl = new FormControl('');
  public organisations: Organisation[] = [];
  public loading = false;

  public constructor(private organisationService: OrganisationService) {}

  public ngOnInit(): void {
    this.loadOrganisations('');

    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe((value) => {
      this.loadOrganisations(value || '');
    });
  }

  public loadOrganisations(term: string): void {
    this.loading = true;

    this.organisationService
      .get(`${this.organisationService.url}/list`, { term, limit: 40 })
      .subscribe({
        next: (response: any) => {
          const data = Array.isArray(response?.data) ? response.data : [];
          this.organisations = data.map((item: object) => new Organisation(item));
          this.loading = false;
        },
        error: () => {
          this.organisations = [];
          this.loading = false;
        }
      });
  }

  public selectOrganisation(organisation: Organisation): void {
    this.selectedOrganisationId = organisation.id;
    this.selected.emit(organisation);
  }

  public isSelected(organisation: Organisation): boolean {
    return Number(this.selectedOrganisationId) === Number(organisation.id);
  }

  public getOrganisationMeta(organisation: Organisation): string {
    const orgType = organisation?.organisation_type?.name || 'Organisation';
    const memberCount = Number((organisation as any)?.membership_count || 0).toLocaleString();
    return `${orgType} · ${memberCount} members`;
  }
}
