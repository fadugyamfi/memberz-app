
import { AppModel } from './app.model';
import { OrganisationEvent } from './organisation-event';
import { OrganisationEventSession } from './organisation-event-session';
import { Member } from './member';
import { OrganisationMemberCategory } from './organisation-member-category';


export class OrganisationEventAttendee extends AppModel {

  
  public _member!: Member | null;
  public _organisation_event!: OrganisationEvent | null;
  public _organisation_session!: OrganisationEventSession | null;
  public member_id!: number;
  public organisation_event_session_id!: number;
  public interested!: boolean;
  public attended!: boolean;
  public _category!: OrganisationMemberCategory | null;
  public _session!: OrganisationEventSession | null;

  constructor(data: object) {
    super(data);
  }

  get organisation_event() {
    return this._organisation_event;
  }

  set organisation_event(value) {
    this._organisation_event = value ? new OrganisationEvent(value) : null;
  }

  get organisation_session() {
    return this._organisation_session;
  }

  set organisation_session(value) {
    this._organisation_session = value ? new OrganisationEventSession(value) : null;
  }

  set member(value) {
    this._member = value ? new Member(value) : null;
  }

  get member() {
    return this._member;
  }

  set category(value) {
    this._category = value ? new OrganisationMemberCategory(value) : null;
  }

  get category() {
    return this._category;
  }

  get session() {
    return this._session;
  }

  set session(value) {
    this._session = value ? new OrganisationEventSession(value) : null;
  }
}
