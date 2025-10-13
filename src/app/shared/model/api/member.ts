
import { AppModel } from './app.model';

export class Member extends AppModel {

  
  public title!: string;
  public first_name!: string;
  public last_name!: string;
  public middle_name!: string;
  public member_image!: any[];
  public profile_photo: any;
  public email!: string;
  public mobile_number!: string;
  public occupation!: string;
  public business_name!: string;
  public dob!: string;
  public nationality!: string;
  public place_of_birth!: string;
  public gender!: string;
  public residential_address!: string;
  public residential_city!: string;
  public residential_region!: string;
  public residential_district!: string;
  public residential_zip_code!: string;
  public marital_status!: string;
  public age!: number;

  constructor(data: object) {
    super(data);
  }

  name() {
    return this.firstThenLastName();
  }

  nameWithTitle() {
    return `${this.title || ''} ${this.fullname()}`.trim();
  }

  firstThenLastName() {
    return `${this.first_name} ${this.last_name || ''}`.trim();
  }

  lastThenFirstName() {
    return `${this.last_name} ${this.first_name || ''}`.trim();
  }

  fullname() {
    return `${this.first_name} ${this.middle_name || ''} ${this.last_name || ''}`.trim();
  }

  thumbnail() {
    return this.profile_photo ? this.profile_photo.thumb_url : null;
  }

  image() {
    return this.profile_photo ? this.profile_photo.url : null;
  }

  residentialAddress() {
    const address = [ this.residential_address ];

    if( this.residential_city ) {
      address.push(this.residential_city);
    }

    if( this.residential_region ) {
      address.push(this.residential_region);
    }

    return address.join(', ');
  }
}
