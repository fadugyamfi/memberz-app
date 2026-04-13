
import { AppModel } from './app.model';

export interface CustomField {
  id: string;
  name: string;
  type: string;
  label: string;
  placeholder?: string;
  required: boolean;
  options?: Array<{ value: string; label: string }>;
}

export class OrganisationSettingType extends AppModel {

  static readonly AUTO_BIRTHDAY_MESSAGING = 12;
  static readonly BIRTHDAY_MESSAGE = 13
  static readonly CUSTOM_FIELDS = 16;
  
  public name!: string;
  public description!: string;
  public type!: string;
  public default!: any;

  constructor(data: object) {
    super(data);
  }
}
