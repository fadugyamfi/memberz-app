
import { AppModel } from './app.model';

export class OrganisationType extends AppModel {

  
  public name!: string;

  constructor(data: object) {
    super(data);
  }
}
