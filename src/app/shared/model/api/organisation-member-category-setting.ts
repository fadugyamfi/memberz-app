
import { AppModel } from './app.model';

export class OrganisationMemberCategorySetting extends AppModel {

  
  public organisation_id!: number;
  public organisation_member_category_id!: number;
  public member_category_setting_id!: number;
  public value!: any;

  constructor(data: object) {
    super(data);
  }
}
