import { Component, OnInit, output, viewChild } from '@angular/core';
import { UntypedFormArray, UntypedFormControl, UntypedFormGroup, Validators, FormsModule, ReactiveFormsModule, FormGroup, FormControl } from '@angular/forms';
import { NgbModal, NgbModalRef, NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { OrganisationRegistrationFormService } from '../../../../shared/services/api/organisation-registration-form.service';
import { EventsService } from '../../../../shared/services/events.service';

import { UiSwitchModule } from 'ngx-ui-switch';
import { TranslateModule } from '@ngx-translate/core';
import { JsonPipe } from '@angular/common';

@Component({
    selector: 'app-custom-field-editor',
    templateUrl: './custom-field-editor.component.html',
    styleUrls: ['./custom-field-editor.component.scss'],
    imports: [
      FormsModule, ReactiveFormsModule, NgbTooltipModule, UiSwitchModule, 
      TranslateModule, JsonPipe
    ]
})
export class CustomFieldEditorComponent implements OnInit {

  readonly customFieldModal = viewChild<any>('customFieldModal');

  public customFieldForm: UntypedFormGroup;
  public modal: NgbModalRef;
  public editing = false;
  public editIndex = 0;

  public readonly create = output<any>();
  public readonly update = output<any>();

  constructor(
    public registrationFormService: OrganisationRegistrationFormService,
    private modalService: NgbModal,
    public events: EventsService
  ) { }

  ngOnInit(): void {
    this.setupForm();
  }

  generateGuid() : string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      var r = Math.random() * 16 | 0,
        v = c == 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  toSnakeCase(str: string) {
    return str && str
      .match(/[A-Z]{2,}(?=[A-Z][a-z]+[0-9]*|\b)|[A-Z]?[a-z]+[0-9]*|[A-Z]|[0-9]+/g)
      ?.map(x => x.toLowerCase())
      .join('_');
  }

  setupForm() {
    this.customFieldForm = new UntypedFormGroup({
      id: new UntypedFormControl(this.generateGuid()),
      name: new UntypedFormControl('', Validators.required),
      type: new UntypedFormControl('text', [Validators.required]),
      label: new FormControl('', [Validators.required]),
      placeholder: new FormControl(''),
      required: new FormControl(false),
      options: new UntypedFormArray([ this.createFieldOptionGroup() ])
    })

    this.customFieldForm.controls.type.valueChanges.subscribe(values => {
      if( values != 'select' ) {
        // Clear options and add one empty option instead of recreating the FormArray
        const optionsArray = this.customFieldForm.controls.options as UntypedFormArray;
        optionsArray.clear();
        optionsArray.push(this.createFieldOptionGroup());
      }
    });
  }

  forceSnakeCase(event: Event) {
    this.customFieldForm.controls.name.setValue( this.toSnakeCase((event.target as HTMLInputElement).value) );
  }

  createFieldOptionGroup() {
    return new FormGroup({
      label: new FormControl(''),
      value: new FormControl('')
    });
  }

  get optionGroups(): UntypedFormArray {
    return this.customFieldForm.controls.options as UntypedFormArray;
  }

  addFieldOptionGroup() {
    this.optionGroups?.push( this.createFieldOptionGroup() );
  }

  removeFieldOptionGroup(index: number) {
    this.optionGroups?.removeAt(index);
  }

  show(group: any = null, index = 0) {
    this.editing = false;
    this.setupForm();

    if( group ) {
      if( group.options && group.options.length > 0 ) {
        // Clear the initial empty option group
        this.optionGroups.clear();
        // Add option groups for each existing option
        group.options.forEach(() => this.addFieldOptionGroup());
      }

      this.editing = true;
      this.editIndex = index;
      this.customFieldForm.patchValue(group);
    }

    this.modal = this.modalService.open(this.customFieldModal(), { size: 'lg' });
  }

  onSubmit(e: Event) {
    e.preventDefault();
    console.log(this.customFieldForm.value);

    if( this.editing ) {
      this.update.emit({ group: this.customFieldForm.value, index: this.editIndex });
    } else {
      this.create.emit( this.customFieldForm.value );
    }

    this.modal.close();
  }

  selectTypeSelected() {
    return this.customFieldForm.value.type == 'select';
  }
}
