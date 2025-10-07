
import { AppModel } from './app.model';

export class SystemSetting extends AppModel {

  
  public setting_type_id!: number;
  public name!: string;
  public type!: string;
  public value: any;
  public description!: string;

  constructor(data: object) {
    super(data);
  }
}
