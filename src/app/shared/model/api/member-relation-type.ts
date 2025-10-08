
import { AppModel } from './app.model';

export class MemberRelationType extends AppModel {

  
  public name!: string;

  constructor(data: object) {
    super(data);
  }
}
