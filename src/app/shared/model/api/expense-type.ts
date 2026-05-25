import { AppModel } from './app.model';
import { Organisation } from './organisation';

export class ExpenseType extends AppModel {

  public organisation_id!: number;
  public name!: string;
  public description!: string;
  public member_required!: 'Required' | 'Not Required' | string;
  public active!: boolean;
  public _organisation!: Organisation | null;

  constructor(data: object) {
    super(data);
  }

  set organisation(value) {
    this._organisation = value ? new Organisation(value) : null;
  }

  get organisation(): Organisation | null {
    return this._organisation;
  }
}