
import { AppModel } from './app.model';
import { OrganisationMember } from './organisation-member';

export class OrganisationMemberImport extends AppModel {

  
  public organisation_id!: number;
  public _organisation_member!: OrganisationMember | null;

  constructor(data: object) {
    super(data);
  }

  set organisation_member(value) {
    this._organisation_member = value ? new OrganisationMember(value) : null
  }

  get organisation_member(): OrganisationMember | null {
    return this._organisation_member;
  }
}
