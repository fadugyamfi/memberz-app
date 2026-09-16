import { Component, Input, OnInit, viewChild } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { MemberImage } from '../../../../shared/model/api/member-image';
import { OrganisationMember } from '../../../../shared/model/api/organisation-member';
import { MemberImageService } from '../../../../shared/services/api/member-image.service';
import { EventsService } from '../../../../shared/services/events.service';
import { AvatarModule } from 'ngx-avatars';

import { NgbModal, NgbModalRef, NgbProgressbarModule } from '@ng-bootstrap/ng-bootstrap';
import { ImageCropperComponent } from '../../image-cropper/image-cropper.component';
import { QrCodeModule } from 'ng-qrcode';
import { ProfileActionsComponent } from '../profile-actions/profile-actions.component';
import { TranslateModule } from '@ngx-translate/core';
import { ToastrService } from 'ngx-toastr';

@Component({
    selector: 'app-profile-header',
    templateUrl: './profile-header.component.html',
    styleUrls: ['./profile-header.component.scss'],
    imports: [AvatarModule, NgbProgressbarModule, ImageCropperComponent, QrCodeModule, ProfileActionsComponent, TranslateModule]
})
export class ProfileHeaderComponent implements OnInit {

  readonly imageViewModal = viewChild<any>('imageViewModal');

  public mbsp: OrganisationMember;

  public profileImageUrl: any;
  public imageUploadProgress = 0;

  public imageModalRef: NgbModalRef;
  public copyingImage = false;
  public downloadingImage = false;

  constructor(
    public events: EventsService,
    public memberImageService: MemberImageService,
    public modalService: NgbModal,
    public toastrService: ToastrService
  ) { }

  ngOnInit(): void {
    this.setupImageUploadEvents();
  }

  @Input()
  set membership(value) {
    this.mbsp = value;

    if ( this.mbsp ) {
      this.profileImageUrl = this.membership.member.image();
    }
  }

  get membership(): OrganisationMember {
    return this.mbsp;
  }

  setupImageUploadEvents() {
    this.events.on(`MemberImage:upload:start`, () => this.imageUploadProgress = 1);
    this.events.on(`MemberImage:upload:progress`, (value) => this.imageUploadProgress = value);
    this.events.on('MemberImage:upload:complete', () => this.imageUploadProgress = 0);
  }

  onCroppedImageSaved(image) {
    this.profileImageUrl = image;

    const memberImage = new MemberImage({
      member_id: this.membership.member_id,
      image_base64: image
    });

    this.memberImageService.createWithUpload(memberImage);
  }

  onImageDoubleClick() {
    if( !this.profileImageUrl ) return;
    this.imageModalRef = this.modalService.open(this.imageViewModal(), { size: 'lg', centered: true });
  }

  async downloadImage() {
    if( !this.profileImageUrl || this.downloadingImage ) return;
    this.downloadingImage = true;

    try {
      const response = await fetch(this.profileImageUrl);
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = `${this.membership?.name() || 'profile'}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      // fallback for cross-origin images that block fetch/blob access
      window.open(this.profileImageUrl, '_blank');
    } finally {
      this.downloadingImage = false;
    }
  }

  async copyImage() {
    if( !this.profileImageUrl || this.copyingImage ) return;
    this.copyingImage = true;

    try {
      const response = await fetch(this.profileImageUrl);
      const blob = await response.blob();

      await navigator.clipboard.write([
        new ClipboardItem({ [blob.type]: blob })
      ]);

      this.toastrService.success('Image copied to clipboard');
    } catch (error) {
      this.toastrService.error('Unable to copy image. Your browser or the image source may not support this.');
    } finally {
      this.copyingImage = false;
    }
  }
}
