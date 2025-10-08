
import { AppModel } from './app.model';


export class OrganisationEventSession extends AppModel {

  
  public session_name!: string;
  public session_dt: any;

  constructor(data: object) {
    super(data);
  }

  get name() {
    return this.session_name;
  }
}
