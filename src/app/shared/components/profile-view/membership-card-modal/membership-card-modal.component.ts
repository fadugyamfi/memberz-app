import { Component, OnInit, input, viewChild } from '@angular/core';
import { NgbModalRef, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { OrganisationMember } from '../../../model/api/organisation-member';
import { MembershipCardComponent, MembershipCardLayout } from '../membership-card/membership-card.component';
import { OrganisationMemberService } from '../../../services/api/organisation-member.service';
import { PrintContentDirective } from '../../../directives/print-content.directive';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-membership-card-modal',
    templateUrl: './membership-card-modal.component.html',
    styleUrls: ['./membership-card-modal.component.scss'],
    imports: [MembershipCardComponent, PrintContentDirective, TranslateModule]
})
export class MembershipCardModalComponent implements OnInit {

  readonly modal = viewChild<any>('cardModal');
  readonly membership = input<OrganisationMember>();

  public modalRef: NgbModalRef;

  constructor(
    public modalService: NgbModal,
    public membershipService: OrganisationMemberService
  ) { }

  ngOnInit(): void {
  }

  /**
   * Kept on the service so the orientation picked here also applies to the
   * membership card list, and vice versa.
   */
  get layout(): MembershipCardLayout {
    return this.membershipService.cardLayout;
  }

  setLayout(layout: MembershipCardLayout) {
    this.membershipService.cardLayout = layout;
  }

  show() {
    this.modalRef = this.modalService.open(this.modal(), { size: 'lg' })
  }

  hide() {
    this.modalRef.close();
  }

}
