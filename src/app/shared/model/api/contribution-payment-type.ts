import { AppModel } from './app.model';

export class ContributionPaymentType extends AppModel {

  
  public name!: string;

  constructor(data: object) {
    super(data);
  }
}
