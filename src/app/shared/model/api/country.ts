
import { AppModel } from './app.model';

export class Country extends AppModel {

  
  // public name: string;
  public capital!: string;
  public active!: number;

  constructor(data: object) {
    super(data);
  }
}
