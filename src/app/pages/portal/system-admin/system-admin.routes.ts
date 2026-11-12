import { Routes } from '@angular/router';

export const SYSTEM_ADMIN_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    loadComponent: () => import('./dashboard/admin-dashboard.component').then(m => m.AdminDashboardComponent),
    data: { title: 'Overview', breadcrumb: 'Overview' }
  },
  {
    path: 'organisations',
    loadComponent: () => import('./organisations/admin-organisations.component').then(m => m.AdminOrganisationsComponent),
    data: { title: 'Organisations', breadcrumb: 'Organisations' }
  },
  {
    path: 'organisations/:id',
    loadComponent: () => import('./organisations/admin-organisation-detail.component').then(m => m.AdminOrganisationDetailComponent),
    data: { title: 'Organisation', breadcrumb: 'Organisation' }
  },
  {
    path: 'members',
    loadComponent: () => import('./members/admin-members.component').then(m => m.AdminMembersComponent),
    data: { title: 'Members', breadcrumb: 'Members' }
  },
  {
    path: 'members/:id',
    loadComponent: () => import('./members/admin-member-detail.component').then(m => m.AdminMemberDetailComponent),
    data: { title: 'Member', breadcrumb: 'Member' }
  },
  {
    path: 'billing',
    loadComponent: () => import('./billing/admin-invoices.component').then(m => m.AdminInvoicesComponent),
    data: { title: 'Billing', breadcrumb: 'Billing' }
  },
  {
    path: 'billing/:id',
    loadComponent: () => import('./billing/admin-invoice-detail.component').then(m => m.AdminInvoiceDetailComponent),
    data: { title: 'Invoice', breadcrumb: 'Invoice' }
  },
  {
    path: 'activities',
    loadComponent: () => import('./activities/admin-activities.component').then(m => m.AdminActivitiesComponent),
    data: { title: 'Activity', breadcrumb: 'Activity' }
  },
  {
    path: 'server-logs',
    loadComponent: () => import('./server-logs/admin-server-logs.component').then(m => m.AdminServerLogsComponent),
    data: { title: 'Server Logs', breadcrumb: 'Server Logs' }
  }
];
