# Memberz Platform — Product Proposal
**Date:** May 2026  
**Scope:** Feature roadmap and self-service portal gap analysis

---

## 1. Platform Overview

Memberz is a multi-tenant membership management platform consisting of two applications:

- **memberz-angular** — The administration portal used by organisation managers and admins. Built with Angular.
- **memberz-ionic** — The member-facing self-service mobile/PWA app. Built with Ionic + Angular (Capacitor-enabled, with an Android target).

### 1.1 Existing Admin Portal Features (memberz-angular)

| Module | Capabilities |
|---|---|
| **Memberships** | Member profiles, membership categories, bulk CSV upload, pending approval workflow, custom fields, registration forms (with custom field builder), group manager (types, groups, leaders, members), anniversaries |
| **Finance** | Income recording, income source / contribution type configuration, receipt settings with auto-numbering and SMS notify, financial reports (top contributors, non-contributors, yearly summary, contributors by type), finance dashboard with trend and breakdown charts |
| **Events** | Event calendar, event list, sessions, attendance recording with QR scan, attendance reports, birthday tracking |
| **Messaging** | SMS broadcast, audience-filtered broadcast lists, message history, SMS credit purchasing, automated birthday messages |
| **Dashboard** | General statistics widget, membership category doughnut chart, finance trend chart, today's birthdays widget |
| **Branches** | Multi-branch / sub-organisation support |
| **Settings** | Admin accounts, roles and permissions, subscription management (Pro tier guard), payment platform configuration, user activity log |
| **Member Profile** | Tabbed view: summary, groups, family members, anniversaries, SMS history, contributions; printable QR digital membership card |
| **Public Pages** | Public member directory, public-facing registration form (sharable link with org slug + form slug) |
| **Auth** | Login, register, forgot / reset password, two-factor authentication (2FA) |
| **Internationalisation** | English, French, Spanish, Portuguese, Akan |

### 1.2 Existing Member Self-Service App Features (memberz-ionic)

| Area | Status |
|---|---|
| Authentication (login, register, forgot/reset password, OTP, 2FA) | Complete |
| My Memberships — list across all user organisations | Complete |
| Membership detail — info card with embedded QR code | Complete |
| Membership detail — groups and anniversaries | Complete |
| Membership detail — payments / contributions with year/type/currency filters | Complete (per-membership view) |
| Membership cancellation | Complete |
| Events — upcoming and past event lists | Complete |
| Event detail — view sessions | Complete |
| Event session — attendance marking (QR scan, member search, manual add) | Complete |
| Create event (admin-level action from member app) | Complete |
| Discover organisations — search and browse public organisations | Complete |
| Settings page shell — logout, refresh | Complete (navigation shell only) |

---

## 2. Proposed New Platform Features

The following five features are proposed to drive member engagement, increase platform stickiness, and provide tangible value to both organisations and individual members.

---

### Feature 1 — Member Self-Service Portal (Completion)

**Summary**  
A dedicated, branded portal where individual members can log in to view and update their own profile, download their digital membership card, check their contribution history, register for upcoming events, and manage their communication preferences.

**Rationale**  
Removing the administrative burden of routine profile update requests frees up organisation admins, while giving members direct ownership of their data significantly improves satisfaction and retention. The foundational Ionic app already exists — the gaps below describe the specific work required to complete it.

**Proposed Scope**

| Capability | Details |
|---|---|
| Profile self-edit | Edit personal details (name, phone, date of birth, occupation, photo), including custom fields defined by the organisation |
| Digital card download & share | Share or download the QR membership card as an image; fix the `loadMembership()` stub in the org dashboard |
| Event self-registration | Members can RSVP / pre-register for upcoming events directly from the member app |
| Notification preferences | Member-controlled opt-in/out for SMS, email, and push notification types |
| Push notifications | In-app notification inbox with read/unread state; push notifications via Capacitor Push Notifications plugin |
| Organisation join flow | Complete the Discover → Organisation page so members can find and submit a registration form to join an organisation |
| Password & security settings | Change password and manage 2FA from within the member app settings |
| Top-level Payments tab | The tab exists as an empty shell; wire it to show contribution history across all memberships |

---

### Feature 2 — Automated Dues & Levy Enforcement

**Summary**  
Allow admins to configure recurring dues or levies per membership category, automatically track compliance vs. arrears, trigger scheduled SMS reminders to defaulters, and surface a compliance report.

**Rationale**  
The finance module records contributions but has no concept of *expected* contributions per period. Without this, admins must manually cross-reference who has paid. Automated enforcement drives consistent revenue for the organisation and creates a clear incentive for members to stay current.

**Proposed Scope**

| Capability | Details |
|---|---|
| Levy configuration | Define a levy (name, amount, currency, frequency — weekly / monthly / annual) per membership category, with an optional grace period |
| Compliance tracking | A compliance status flag (`compliant`, `grace`, `in_arrears`) computed on each membership profile from the levy schedule vs. recorded contributions |
| Compliance dashboard | Filterable list of members in arrears grouped by levy type; exportable to Excel |
| Automated SMS reminders | Configurable reminder schedule (e.g. 7 days before due, on due date, 7 days after) using the existing SMS broadcast infrastructure |
| Arrears report | Extension of the existing Finance reports module; exportable alongside the Non-Contributing Members report |
| Compliance badge on member profiles | Visual indicator on the Profiles list and member profile view in the admin portal |

---

### Feature 3 — Event Ticketing & Online Pre-Registration

**Summary**  
Extend the Events module so that events can have online pre-registration with capacity limits, optional ticket types (free or paid), QR code generation per registrant, and a mobile check-in interface on the day of the event.

**Rationale**  
Attendance is currently recorded manually after the fact by an admin. Pre-registration gives the organisation a headcount in advance, paid ticketing opens a direct revenue channel, and QR-based check-in reduces queuing and manual errors on event day.

**Proposed Scope**

| Capability | Details |
|---|---|
| Event registration configuration | Toggle pre-registration on/off per event; set capacity limit; configure registration open/close dates |
| Ticket types | Define ticket tiers per event (e.g. General, VIP) with optional fixed price, currency, and per-person limit |
| Online registration form | Public-facing page (accessible without login) for event pre-registration; integrates with existing custom fields infrastructure |
| Payment integration | Paid tickets processed through existing configured payment platforms (Paystack etc.) |
| Registrant QR code | Auto-generated unique QR code per confirmed registrant, delivered via SMS and/or email |
| Check-in interface | Mobile-optimised page (Ionic) for scanning registrant QR codes on event day, with real-time headcount display |
| Attendance reconciliation | Cross-reference pre-registered vs. checked-in attendees in the existing attendance report |

---

### Feature 4 — Welfare & Benefits Management

**Summary**  
A dedicated module for organisations that administer member welfare schemes — emergency loans, funeral support, medical grants, bursaries, etc. Members or admins submit benefit applications, a configurable approval workflow routes them, disbursements are recorded, and eligibility can be automatically gated on membership standing.

**Rationale**  
This addresses a core use case for many of the membership organisations in the platform's target market (churches, cooperatives, professional associations). None of the current modules handle this workflow, making it a high-value differentiator. Linking eligibility to dues compliance (Feature 2) also incentivises levy payment.

**Proposed Scope**

| Capability | Details |
|---|---|
| Benefit type configuration | Define benefit types (name, description, funding cap, eligibility rules — e.g. minimum tenure, dues compliance, active membership) |
| Member application form | Member-facing form (admin portal and self-service app) to apply for a benefit, with custom field support and document upload |
| Multi-stage approval workflow | Configurable approval stages (e.g. Group Leader → Finance Officer → Administrator); email/SMS notification at each stage |
| Application status tracking | Members can see their application status in the self-service app; admins have a full pipeline view |
| Disbursement recording | Record disbursement amount, date, and payment method; link to Finance module as an expense category |
| Welfare reports | Applications by benefit type, approval rate, total disbursed per period |

---

### Feature 5 — Member Engagement & Retention Analytics

**Summary**  
A smart analytics dashboard that layers engagement signals across all modules — attendance frequency, contribution regularity, group participation, SMS responsiveness — into a single **Member Engagement Score** per person, with at-risk alerting and organisation-wide trend views.

**Rationale**  
Currently the platform stores rich behavioural data (attendance, contributions, messaging) but surfaces it only in isolated reports. An engagement score transforms the platform from a record-keeping tool into a proactive retention tool. Organisations gain a clear reason to check the dashboard regularly, directly increasing daily active usage.

**Proposed Scope**

| Capability | Details |
|---|---|
| Engagement Score | Weighted composite of: event attendance rate, contribution compliance rate, group participation, response to SMS broadcasts (configurable weights per organisation) |
| At-risk alerts | Configurable threshold (e.g. score below 30 for 60 days) triggers an at-risk flag; admins see an at-risk member list |
| Engagement leaderboard | Top engaged members list; optionally visible to members in the self-service app to drive friendly competition |
| Trend charts | Organisation-wide average engagement score over selectable date ranges |
| One-click outreach | From the at-risk list, send a targeted SMS nudge to selected members using the existing broadcast infrastructure |
| Segment comparison | Compare engagement by membership category, group, or branch |

---

## 3. Member Self-Service Portal — Detailed Gap Analysis

The Ionic app (`memberz-ionic`) is the in-progress implementation of Feature 1. The table below maps each proposed capability to its current build state and identifies the specific work remaining.

### 3.1 What Is Already Built

| Capability | Notes |
|---|---|
| Auth (login, register, forgot/reset, OTP, 2FA) | Fully implemented |
| My Memberships list | Implemented; lists across all user organisations |
| Membership detail — info card with QR code | Implemented (`MembershipInfoComponent`) |
| Membership detail — groups & anniversaries tabs | Implemented |
| Membership detail — payments tab with filters | Implemented as a sub-view within `DetailsComponent` |
| Membership cancellation | Implemented |
| Events — upcoming & past lists | Implemented |
| Event detail — view sessions | Implemented |
| Event session — QR scan, member search, manual add | Implemented (`CardScannerComponent`, `MemberSearchComponent`) |
| Create event | Implemented (`CreateEventPage`) |
| Discover organisations | Implemented (`DiscoverPage` with search) |
| Settings page shell | Navigation shell exists; icons link to sub-pages that do not yet exist |

### 3.2 Gaps

| Gap | Current State | Work Required |
|---|---|---|
| **Profile self-edit** | Settings has an edit icon but no sub-page routing or component exists | Build `EditProfilePage`; wire personal details form + photo upload; support custom fields from org category config |
| **Digital card download / share** | QR renders in `MembershipInfoComponent` but no share/download action; `OrganisationsDashboard.loadMembership()` is an empty stub | Add native share via Capacitor Share API; fix the `loadMembership()` stub |
| **Event self-registration / RSVP** | No registration action exists; the event detail page is read-only for members | Add RSVP / registration endpoint calls to `EventDetailsPage`; show confirmation with QR ticket |
| **Notification preferences** | Not implemented anywhere in the Ionic app | Build `NotificationPreferencesPage`; connect to API to persist per-member opt-in/out settings |
| **Push notifications** | No push notification service, no notification inbox | Integrate Capacitor Push Notifications; build a notification inbox page; replicate the SSE listener from the Angular admin app |
| **Organisation discover → join flow** | `DiscoverPage` finds organisations but tapping one is a dead end | Complete `discover/organisation` page; embed the registration form flow using existing `RegistrationFormComponent` patterns |
| **Password & security settings** | Icon links exist in `SettingsPage` but `settings-routing.module.ts` only has a single route pointing to itself | Build `ChangePasswordPage` and `SecuritySettingsPage`; add routes |
| **Top-level Payments tab** | `PaymentsPage` is an empty component shell (`payments.page.ts` imports only Ionic UI primitives with no data logic) | Wire to contribution API; reuse filter and total components already built in the membership detail view |

### 3.3 Recommended Priority Order

| # | Gap | Effort | Member Impact |
|---|---|---|---|
| 1 | Profile self-edit | Medium | High |
| 2 | Top-level Payments tab | Low | High |
| 3 | Event self-registration | Medium | High |
| 4 | Password & security settings | Low | Medium |
| 5 | Digital card download / share + dashboard fix | Low | Medium |
| 6 | Organisation discover → join flow | Medium | Medium |
| 7 | Push notifications + notification inbox | High | High |
| 8 | Notification preferences | Low | Medium |

---

## 4. Summary

| Feature | Type | Effort Estimate |
|---|---|---|
| Member Self-Service Portal (completion) | Mobile / PWA | Medium — fills defined gaps in an existing codebase |
| Automated Dues & Levy Enforcement | Admin portal + finance module extension | Medium |
| Event Ticketing & Online Pre-Registration | Admin portal + events module + public page | Large |
| Welfare & Benefits Management | New module (admin portal + self-service app) | Large |
| Member Engagement & Retention Analytics | New dashboard module (admin portal) | Medium |
