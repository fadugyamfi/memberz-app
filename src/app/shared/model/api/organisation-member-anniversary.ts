
import { AppModel } from './app.model';
import { OrganisationAnniversary } from './organisation-anniversary';
import { OrganisationMember } from './organisation-member';

export class OrganisationMemberAnniversary extends AppModel {

  
  public organisation_member_id!: number;
  public organisation_anniversary_id!: number;
  public orgAnniv!: OrganisationAnniversary | null;
  public orgMem!: OrganisationMember | null;
  public value!: number;
  public note!: string;
  public active!: boolean;

  constructor(data: object) {
    super(data);
  }

  get organisation_anniversary(): OrganisationAnniversary | null {
    return this.orgAnniv;
  }

  set organisation_anniversary(value) {
    this.orgAnniv = value ? new OrganisationAnniversary(value) : null;
  }

  get organisation_member(): OrganisationMember | null {
    return this.orgMem;
  }

  set organisation_member(value) {
    this.orgMem = value ? new OrganisationMember(value) : null;
  }

}
