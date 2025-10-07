
import { AppModel } from './app.model';
import { OrganisationGroup } from './organisation-group';
import { OrganisationMember } from './organisation-member';

export class OrganisationMemberGroup extends AppModel {

  
  public organisation_group_id!: number;
  public organisation_member_id!: number;
  private orgGroup!: OrganisationGroup | null;
  private orgMember!: OrganisationMember | null;

  constructor(data: object) {
    super(data);
  }

  get organisation_group(): OrganisationGroup | null {
    return this.orgGroup;
  }

  set organisation_group(value) {
    this.orgGroup = value ? new OrganisationGroup(value) : null;
  }

  get organisation_member(): OrganisationMember | null {
    return this.orgMember;
  }

  set organisation_member(value) {
    this.orgMember = value ? new OrganisationMember(value) : null;
  }
}
