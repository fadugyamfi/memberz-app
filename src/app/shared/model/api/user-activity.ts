import { AppModel } from './app.model';
import { MemberAccount } from './member-account';
import { Organisation } from './organisation';
import moment from 'moment';

export class UserActivity extends AppModel {


  public log_name!: string;
  public description!: string;
  public _causer!: MemberAccount;
  public organisation?: Organisation;

  constructor(data: object) {
    super(data);
  }

  set causer(value) {
    this._causer = new MemberAccount(value);
  }

  get causer(): MemberAccount {
    return this._causer;
  }

  timeAgo() {
    return moment(this.created_at).fromNow();
  }
}
