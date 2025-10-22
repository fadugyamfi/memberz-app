import { Component, OnInit, output, viewChild, ElementRef, input } from '@angular/core';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { OrganisationEvent } from '../../../shared/model/api/organisation-event';
import { DatePipe } from '@angular/common';

@Component({
    selector: 'app-event-detail-modal',
    templateUrl: './event-detail-modal.component.html',
    styleUrls: ['./event-detail-modal.component.scss'],
    imports: [TranslateModule, DatePipe],
    standalone: true
})
export class EventDetailModalComponent implements OnInit {

  event = input<OrganisationEvent>();
  private modalRef!: NgbModalRef;

  readonly eventDetailModal = viewChild<ElementRef>('eventDetailModal');
  readonly editEvent = output<OrganisationEvent>();
  readonly deleteEvent = output<OrganisationEvent>();

  constructor(
    private modalService: NgbModal
  ) { }

  ngOnInit(): void {
  }

  open(event: OrganisationEvent): void {
    this.modalRef = this.modalService.open(this.eventDetailModal(), { 
      size: 'lg', backdrop: 'static' 
    });
  }

  onEdit(): void {
    const evt = this.event();
    if (evt) {
      this.editEvent.emit(evt);
      this.closeModal();
    }
  }

  onDelete(): void {
    const evt = this.event();
    if (evt && confirm('Are you sure you want to delete this event?')) {
      this.deleteEvent.emit(evt);
      this.closeModal();
    }
  }

  closeModal(): void {
    if (this.modalRef) {
      this.modalRef.close();
    }
  }
}
