import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';

import { ExpenditureComponent } from './expenditure.component';
import { ExpenseService } from '../../../../shared/services/api/expense.service';
import { ExpenseTypeService } from '../../../../shared/services/api/expense-type.service';
import { ExpenseAccountService } from '../../../../shared/services/api/expense-account.service';
import { BankService } from '../../../../shared/services/api/bank.service';
import { CurrencyService } from '../../../../shared/services/api/currency.service';
import { OrganisationService } from '../../../../shared/services/api/organisation.service';
import { EventsService } from '../../../../shared/services/events.service';

describe('ExpenditureComponent', () => {
  let component: ExpenditureComponent;
  let fixture: ComponentFixture<ExpenditureComponent>;

  const eventsMock = {
    on: () => {},
    off: () => {}
  };

  const orgServiceMock = {
    getActiveOrganisation: () => ({ id: 1 })
  };

  const apiServiceMock = {
    getAll: () => of([]),
    hasZeroItems: () => true,
    hasItems: () => false,
    fetching: false,
    pagingMeta: { from: 1 }
  };

  const modalMock = {
    open: () => {},
    dismissAll: () => {}
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ExpenditureComponent],
      providers: [
        { provide: ExpenseService, useValue: apiServiceMock },
        { provide: ExpenseTypeService, useValue: apiServiceMock },
        { provide: ExpenseAccountService, useValue: apiServiceMock },
        { provide: BankService, useValue: apiServiceMock },
        { provide: CurrencyService, useValue: apiServiceMock },
        { provide: OrganisationService, useValue: orgServiceMock },
        { provide: EventsService, useValue: eventsMock },
        { provide: NgbModal, useValue: modalMock }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ExpenditureComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
