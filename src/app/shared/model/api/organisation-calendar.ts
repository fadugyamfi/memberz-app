
import { AppModel } from './app.model';

export class OrganisationCalendar extends AppModel {

  
  public name!: string;
  public color!: string;
  public is_default!: boolean;
  public selected: boolean = false;

  constructor(data: object) {
    super(data);
  }
}
