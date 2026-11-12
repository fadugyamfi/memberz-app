import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule, ReactiveFormsModule, UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { AvatarModule } from 'ngx-avatars';
import { PageEvent, PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { MemberAccount } from '../../../../shared/model/api/member-account';
import { AdminMemberAccountService } from '../../../../shared/services/api/admin-member-account.service';
import { StorageService } from '../../../../shared/services/storage.service';

@Component({
  selector: 'app-admin-members',
  standalone: true,
  imports: [AvatarModule, DatePipe, RouterLink, FormsModule, ReactiveFormsModule, TranslateModule, PaginationComponent],
  templateUrl: './admin-members.component.html'
})
export class AdminMembersComponent implements OnInit {
  public accounts: MemberAccount[] | null = null;
  public searchForm: UntypedFormGroup;
  public failed = false;

  private readonly searchKey = 'admin_member_search';
  private readonly pagingKey = 'admin_member_paging';

  constructor(
    public adminMemberAccountService: AdminMemberAccountService,
    public storage: StorageService
  ) {
    this.searchForm = new UntypedFormGroup({
      term: new UntypedFormControl(''),
      active: new UntypedFormControl(''),
      deleted: new UntypedFormControl(false)
    });
  }

  ngOnInit(): void {
    if (this.storage.isValid(this.searchKey)) {
      this.searchForm.patchValue(this.storage.get(this.searchKey));
    }

    const paging = this.storage.isValid(this.pagingKey) ? this.storage.get(this.pagingKey) : null;
    this.find(paging?.page || 1, paging?.limit || 15);
  }

  find(page = 1, limit = 15) {
    this.accounts = null;
    this.failed = false;

    this.storage.set(this.searchKey, this.searchForm.value, 60, 'minutes');
    this.storage.set(this.pagingKey, { page, limit }, 60, 'minutes');

    const { term, active, deleted } = this.searchForm.value;

    this.adminMemberAccountService.getAll({ term, active, deleted: deleted ? 1 : '', page, limit }).subscribe({
      next: accounts => this.accounts = accounts,
      error: () => {
        this.accounts = [];
        this.failed = true;
      }
    });
  }

  onSearch(e?: Event) {
    e?.preventDefault();
    this.find(1, this.storage.get(this.pagingKey)?.limit || 15);
  }

  reset() {
    this.searchForm.reset({ term: '', active: '', deleted: false });
    this.onSearch();
  }

  onPaginate(event: PageEvent) {
    this.find(event.page, event.limit);
  }
}
