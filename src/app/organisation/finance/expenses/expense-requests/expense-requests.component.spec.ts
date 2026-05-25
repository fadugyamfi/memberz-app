import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';

import { ExpenseRequestsComponent } from './expense-requests.component';
import { ExpenseRequestService } from '../../../../shared/services/api/expense-request.service';
import { ExpenseRequestItemService } from '../../../../shared/services/api/expense-request-item.service';
import { ExpenseTypeService } from '../../../../shared/services/api/expense-type.service';
import { ExpenseAccountService } from '../../../../shared/services/api/expense-account.service';
import { CurrencyService } from '../../../../shared/services/api/currency.service';
import { ExpenseService } from '../../../../shared/services/api/expense.service';
import { OrganisationService } from '../../../../shared/services/api/organisation.service';
import { of } from 'rxjs';

describe('ExpenseRequestsComponent', () => {
  let component: ExpenseRequestsComponent;
  let fixture: ComponentFixture<ExpenseRequestsComponent>;

  beforeEach(async () => {
    const expenseRequestServiceMock = {
      fetching: false,
      pagingMeta: { from: 1 },
      getAll: jasmine.createSpy().and.returnValue(of([]))
    };
    const expenseRequestItemServiceMock = { post: jasmine.createSpy(), put: jasmine.createSpy(), delete: jasmine.createSpy() };
    const expenseTypeServiceMock = { getAll: jasmine.createSpy().and.returnValue(of([])), getItems: jasmine.createSpy().and.returnValue([]) };
    const expenseAccountServiceMock = { getAll: jasmine.createSpy().and.returnValue(of([])), getItems: jasmine.createSpy().and.returnValue([]) };
    const currencyServiceMock = { getAll: jasmine.createSpy().and.returnValue(of([])), getItems: jasmine.createSpy().and.returnValue([]) };
    const expenseServiceMock = { post: jasmine.createSpy() };
    const organisationServiceMock = { getActiveOrganisation: jasmine.createSpy().and.returnValue({ id: 1 }) };

    await TestBed.configureTestingModule({
      declarations: [ExpenseRequestsComponent],
      providers: [
        { provide: ExpenseRequestService, useValue: expenseRequestServiceMock },
        { provide: ExpenseRequestItemService, useValue: expenseRequestItemServiceMock },
        { provide: ExpenseTypeService, useValue: expenseTypeServiceMock },
        { provide: ExpenseAccountService, useValue: expenseAccountServiceMock },
        { provide: CurrencyService, useValue: currencyServiceMock },
        { provide: ExpenseService, useValue: expenseServiceMock },
        { provide: OrganisationService, useValue: organisationServiceMock }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ExpenseRequestsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
