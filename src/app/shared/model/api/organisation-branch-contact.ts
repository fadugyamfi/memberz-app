
import { AppModel } from './app.model';
import { Member } from './member';
import { Organisation } from './organisation';

export class OrganisationBranchContact extends AppModel {

  public organisation_id!: number;
  public organisation_branch_id!: number;
  public member_id!: number;
  public _organisation!: Organisation | null;
  public _organisation_branch!: Organisation | null;
  public _member!: Member | null;
  public name!: string;
  public role!: string
  public phone!: string;
  public email!: string;
  public is_primary!: boolean;

  constructor(data: object) {
    super(data);
  }

  public get organisation(): Organisation | null {
    return this._organisation;
  }

  public set organisation(value: any) {
    this._organisation = value ? new Organisation(value) : null;
  }

  public get organisation_branch(): Organisation | null {
    return this._organisation_branch;
  }

  public set organisation_branch(value: any) {
    this._organisation_branch = value ? new Organisation(value) : null;
  }

  public get member(): Member | null {
    return this._member;
  }

  public set member(value: any) {
    this._member = value ? new Member(value) : null;
  }
}
