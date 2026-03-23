
import { AppModel } from './app.model';
import { OrganisationGroup } from './organisation-group';

export class OrganisationGroupType extends AppModel {

  
  public name!: string;
  public orgGroups ?: OrganisationGroup[];
  public description!: string;
  public organisation_id!: number;
  public show_on_reg_forms!: number;
  public allow_multi_select!: number;

  constructor(data: object) {
    super(data);
  }

  set organisation_groups(groups) {
    this.orgGroups = groups ? groups.map(group => new OrganisationGroup(group)) : undefined;
  }

  get organisation_groups(): OrganisationGroup[] | undefined {
    return this.orgGroups;
  }
}
