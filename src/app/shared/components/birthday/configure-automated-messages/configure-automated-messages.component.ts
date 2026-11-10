import Swal from "sweetalert2";
import { Component, OnInit, input, viewChild } from "@angular/core";
import { EventsService } from "../../../services/events.service";
import {
  UntypedFormGroup,
  UntypedFormControl,
  Validators,
  FormsModule,
  ReactiveFormsModule,
} from "@angular/forms";
import { OrganisationSetting } from "../../../model/api/organisation-setting";
import { OrganisationSettingService } from "../../../services/api/organisation-setting.services";
import { TranslateModule } from "@ngx-translate/core";
import {
  NgbDropdownModule,
  NgbModal,
  NgbModalRef,
} from "@ng-bootstrap/ng-bootstrap";
import { NgClass } from "@angular/common";

@Component({
  selector: "app-configure-automated-messages",
  templateUrl: "./configure-automated-messages.component.html",
  styleUrls: ["./configure-automated-messages.component.scss"],
  imports: [
    FormsModule,
    ReactiveFormsModule,
    TranslateModule,
    NgbDropdownModule,
    NgClass,
  ],
})
export class ConfigureAutomatedMessagesComponent implements OnInit {
  readonly buttonClass = input("btn btn-outline-primary");
  readonly modal = viewChild<any>("configureModal");

  public messageForm!: UntypedFormGroup;
  public orgSettings!: OrganisationSetting[];
  public birthdayMessageSetting: OrganisationSetting | null | undefined = null;
  public birthdayMessageSendTimeSetting:
    | OrganisationSetting
    | null
    | undefined = null;
  public birthdayMessageTypeId = 13;
  public birthdayMessageTimeToSendTypeId = 14;
  public autoBirthdayMessagingTypeId = 12;
  public chars = 0;
  public messages = 0;
  public modalRef!: NgbModalRef;
  public autoBirthdayMessagingSetting: OrganisationSetting | null | undefined =
    null;

  constructor(
    public organisationSettingService: OrganisationSettingService,
    public events: EventsService,
    public modalService: NgbModal,
  ) {}

  ngOnInit(): void {
    this.setupEventListeners();
    this.fetchOrganisationSetting();
    this.setupMessageForm();
  }

  /**
   * Opens the modal
   */
  show() {
    this.modalRef = this.modalService.open(this.modal(), {
      size: "lg",
      backdrop: "static",
    });
  }

  /**
   * Closes the modal
   */
  hide() {
    if (this.modalRef) {
      this.modalRef.close();
    }
  }

  /**
   * Sets up the message form group and validations
   */
  setupMessageForm() {
    this.birthdayMessageSetting = this.orgSettings.find(
      (setting) =>
        setting.organisation_setting_type_id === this.birthdayMessageTypeId,
    );
    this.birthdayMessageSendTimeSetting = this.orgSettings.find(
      (setting) =>
        setting.organisation_setting_type_id ===
        this.birthdayMessageTimeToSendTypeId,
    );
    this.autoBirthdayMessagingSetting = this.orgSettings.find(
      (setting) =>
        setting.organisation_setting_type_id ===
        this.autoBirthdayMessagingTypeId,
    );

    this.messageForm = new UntypedFormGroup({
      message: new UntypedFormControl("", Validators.required),
      oldMessage: new UntypedFormControl(
        this.birthdayMessageSetting ? this.birthdayMessageSetting.value : "",
      ),
      timeToSendInput: new UntypedFormControl(
        this.birthdayMessageSendTimeSetting?.value || "06:00",
      ),
      autoBirthdayMessaging: new UntypedFormControl(
        this.autoBirthdayMessagingSetting?.value || false,
      ),
    });
  }

  get autoMessagingLabel(): string {
    return this.isAutoMessagingEnabled()
      ? "Disable"
      : "Enable";
  }

  toggleAutoMessaging() {
    const newValue = !this.isAutoMessagingEnabled();

    Swal.fire({
      title: "Updating Configuration",
      text: "Updating automated birthday messaging setting.",
      icon: "info",
    });
    Swal.showLoading();

    if (!this.autoBirthdayMessagingSetting) {
      this.organisationSettingService.createSetting(
        newValue,
        this.autoBirthdayMessagingTypeId,
      );
      return;
    }

    this.organisationSettingService.updateSetting(
      this.autoBirthdayMessagingSetting?.id,
      newValue,
      this.autoBirthdayMessagingTypeId,
    );

    this.autoBirthdayMessagingSetting.value = newValue;
    this.messageForm?.patchValue(
      { autoBirthdayMessaging: newValue },
      { emitEvent: false },
    );
  }

  onSend(e: Event) {
    e.preventDefault();

    if (!this.messageForm.value.message) {
      return;
    }

    Swal.fire({
      title: "Submitting Configuration",
      text: "Submitting automated birthday message configuration.",
      icon: "info",
    });
    Swal.showLoading();

    if (!this.birthdayMessageSetting) {
      this.organisationSettingService.createSetting(
        this.messageForm.value.message,
        this.birthdayMessageTypeId,
      );

      this.organisationSettingService.createSetting(
        this.messageForm.value.timeToSendInput,
        this.birthdayMessageTimeToSendTypeId,
      );

      return;
    }

    this.organisationSettingService.updateSetting(
      this.birthdayMessageSetting?.id,
      this.messageForm.value.message,
      this.birthdayMessageTypeId,
    );

    this.organisationSettingService.updateSetting(
      this.birthdayMessageSendTimeSetting?.id,
      this.messageForm.value.timeToSendInput,
      this.birthdayMessageTimeToSendTypeId,
    );
  }

  setupEventListeners() {
    this.events.on("OrganisationSetting:created", () => {
      this.organisationSettingService.refreshOrgSetting();
      Swal.close();
      this.messageForm.patchValue({
        oldMessage: this.messageForm.value.message,
        message: "",
      });
      this.hide();
    });

    this.events.on("OrganisationSetting:updated", () => {
      this.organisationSettingService.refreshOrgSetting();
      Swal.close();
      this.messageForm.patchValue({
        oldMessage: this.messageForm.value.message,
        message: "",
      });
      this.hide();
    });

    this.events.on("OrganisationSetting:loaded", () => {
      this.fetchOrganisationSetting();
      this.setupMessageForm();
    });
  }

  fetchOrganisationSetting() {
    this.orgSettings = this.organisationSettingService.getOrganisationSettings();

    if( !this.orgSettings || this.orgSettings.length === 0 ) {
      this.organisationSettingService.refreshOrgSetting();
    }
  }

  trackChars(e: Event) {
    const target = e.target || e.currentTarget;
    this.chars = (target as HTMLInputElement).value.length;
    this.messages = Math.ceil(this.chars / 160);
  }

  public isAutoMessagingEnabled(): boolean {
    const value = this.autoBirthdayMessagingSetting?.value;
    return value === true || value === "true" || value === 1 || value === "1";
  }

  get autoMessagingIcon(): string {
    return this.isAutoMessagingEnabled()
      ? "fa fa-stop-circle"
      : "fa fa-play-circle";
  }

  get autoMessagingTextClass(): string {
    return this.isAutoMessagingEnabled() ? "text-danger" : "text-success";
  }
}
