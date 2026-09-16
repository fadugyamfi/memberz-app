import { Component, OnInit, ViewChild, input } from '@angular/core';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { Organisation } from '../../../model/api/organisation';
import { OrganisationMember } from '../../../model/api/organisation-member';
import { OrganisationService } from '../../../services/api/organisation.service';
import { AvatarModule } from 'ngx-avatars';
import { QrCodeModule } from 'ng-qrcode';
import { UpperCasePipe, DatePipe } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';

export type MembershipCardLayout = 'horizontal' | 'vertical';

@Component({
    selector: 'app-membership-card',
    templateUrl: './membership-card.component.html',
    styleUrls: ['./membership-card.component.scss'],
    imports: [AvatarModule, QrCodeModule, UpperCasePipe, DatePipe, TranslateModule]
})
export class MembershipCardComponent implements OnInit {

  readonly membership = input<OrganisationMember | undefined>(undefined);

  /**
   * Orientation of the rendered card. The vertical layout is sized like a
   * debit card standing on its short edge (54mm x 85.6mm) and dedicates a
   * large area to the QR code so it stays scannable once printed and cut.
   */
  readonly layout = input<MembershipCardLayout>('horizontal');

  public organisation: Organisation | null = null;

  /**
   * Applied as an inline style on the generated QR canvas so the size survives
   * printing, where the canvas is swapped out for an <img> snapshot and any
   * component scoped styling no longer matches.
   */
  public readonly qrCodeStyle = { width: '100%', height: '100%', display: 'block' };

  constructor(
    public modalService: NgbModal,
    public organisationService: OrganisationService
  ) { }

  ngOnInit(): void {
    this.organisation = this.organisationService.getActiveOrganisation();
  }

  /**
   * "Church · Taifa" style subtitle shown under the organisation name on the
   * vertical card header. Either half is omitted if not set.
   */
  organisationSubtitle(): string {
    const parts = [
      this.organisation?.organisation_type?.name,
      this.organisation?.city
    ].filter((part): part is string => !!part);

    return parts.join(' · ');
  }
}
