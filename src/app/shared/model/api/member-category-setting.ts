import { AppModel } from './app.model';

export const MemberCategorySettingOption = {
  ADDITIONAL_PROFILE_INFO: 1,
  LOCATION_INFO: 2,
  FAMILY_INFO: 3,
  GROUP_INFO: 4,
  ANNIVERSARY_INFO: 5,
  NOTES: 6,
  ACTIVITY_FEED: 8,
  BIRTHDAYS: 9,
  MEDICAL_INFO: 10,
}

export class MemberCategorySetting extends AppModel {
  
  public name!: string;
  public description!: string;
  public type!: string;
  public default!: string;
  public position!: number;

  constructor(data: object) {
    super(data);
  }
}
