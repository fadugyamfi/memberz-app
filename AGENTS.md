# Memberz — Organisation Portal

Angular 20 single-page app for church / membership organisation administration:
member profiles, groups, attendance, events, SMS + email messaging, finance
(contributions, expenses), and public registration / directory pages.

It is a pure frontend. All data comes from the Memberz REST API
(`environment.api.url`), a separate Laravel backend.

The repo is an Nx workspace wrapping a single Angular CLI application named
**`memberz-org`** (see `project.json`). `projects/slydepay-angular` is a dormant
secondary library and is not part of the main build.

## Commands

```bash
npm run start          # dev server on http://localhost:4200
npm run build          # development build -> dist/memberz-org
npm run build-prod     # production build (optimised, budgets enforced)
npm run build-staging  # staging build
npm run test           # Karma + Jasmine unit tests
npm run lint           # nx lint
npm run i18n:extract   # rescan templates and update src/assets/i18n/*.json
```

- `npx nx build --skip-nx-cache` is the quickest full check of a change: it runs
  AOT, so it catches template type errors that `tsc --noEmit` misses.
- `npx tsc -p tsconfig.app.json --noEmit` type-checks TS only (no templates) and
  is much faster when you only touched `.ts` files.
- Node 20+ required.

## Layout

```
src/app/
  auth/              login, registration, password reset
  pages/             public + portal pages (about, registration, directory, portal)
  organisation/      the admin app, one lazy NgModule per area:
                     dashboard, memberships, messaging, finance, events,
                     branches, settings
  print/             routes rendered into the named `print` router outlet
  shared/
    components/      reusable UI, including profile-view/* (the member card,
                     profile header, actions, flyout)
    directives/      adminHasPermission, viewProfile, ngPrintContent, ...
    guard/           route guards (auth, admin, subscription tier, features)
    model/api/       one class per API resource, all extending AppModel
    services/api/    one service per API resource, all extending APIService<T>
    services/        cross-cutting: events, storage, print, excel, pdf, nav
    shared.module.ts legacy aggregate NgModule, still imported by some feature
                     modules; new work should not need it
```

Routing is three-layered: `app-routing.module.ts` mounts a **layout shell**
component per top-level area (`full-layout`, `portal-layout`,
`organisation-layout`, `print-layout`) and lazy-loads a feature module beneath
it. Feature modules then lazy-load individual components via `loadComponent`.

## Core patterns

These are load-bearing — follow them rather than inventing alternatives.

### `APIService<T>` — every API resource

`shared/services/api/api.service.ts` is the base for all ~60 resource services.
A subclass sets `url`, `model` and `model_name` in its constructor and inherits
`getAll` / `getById` / `create` / `update` / `remove`, batch operations,
pagination (`pagingMeta`), request flags (`requesting`, `saving`, `deleting`)
and caching.

Mutations do **not** return data to the caller — they subscribe internally and
announce the result through `EventsService` as `` `${model_name}:created` ``,
`:updated`, `:deleted`, `:all:fetched`, `:selected`, `:paging`. Components
listen for those in `setupEvents()` and must unregister in `ngOnDestroy()`.

Resource services are `providedIn: 'root'`, so they also double as the place to
hang **shared view state** (e.g. `OrganisationMemberService.showCards`,
`sortedAlpha`, `cardLayout`) that several components need to agree on.

### `AppModel` — every API model

`shared/model/api/app.model.ts` assigns the raw JSON onto itself in the
constructor. Subclasses add typed fields plus derived *methods* (not getters
where it can be avoided) such as `fullname()`, `image()`, `hasPermission()`.
Responses are mapped with `new this.model(data)` inside `APIService`.

### `EventsService`

A tiny global pub/sub (`on` / `off` / `trigger`). Used for API lifecycle events
and for UI coordination across unrelated components (`open:membership:flyout`,
`switching_organisation`, `toast`). Note `off(name)` pops a *single* listener,
so pair every `on` with exactly one `off`.

### `StorageService`

Wraps `localStorage` / `sessionStorage` with an expiry stamp. `set(key, value,
duration, unit)` + `isValid(key)` + `get(key)`. Used for the auth token, the
active organisation, and short-lived search-result caches. `clearAll()` only
clears keys the service has seen this session, hence the `untrack()` calls
around preferences that should survive a logout.

### Multi-tenancy

`OrganisationInterceptor` stamps `X-Tenant-Id` (the active organisation's uuid)
on every API request. `OrganisationService.getActiveOrganisation()` is the
source of truth; components read it rather than passing it around.

## Conventions

- **Standalone components.** Nearly everything is standalone with an explicit
  `imports: [...]` array. Only ~10 legacy components still use
  `standalone: false`. Feature *modules* remain, but purely as lazy-loading
  route containers.
- **Signal inputs.** New and migrated components use `input()`, `model()`,
  `output()`, `viewChild()`. Read them as function calls in templates:
  `membership()?.fullname()`. Older `@Input()` components still exist; don't mix
  the two styles inside one component.
- **Constructor injection**, not `inject()`, and dependencies are usually
  `public` so templates can reach service state directly.
- **Control flow** uses the `@if` / `@for` / `@else` block syntax, not
  `*ngIf` / `*ngFor`.
- **SCSS** per component (`project.json` sets this as the schematic default).
  Production builds warn above **6 KB per component stylesheet**.
- **Styling** is Bootstrap 5 plus the bundled admin theme in
  `src/assets/scss/`. Icons are **Font Awesome 4.7** (`fa fa-…`), not FA5+.
- **All user-facing strings** go through the `translate` pipe. Missing keys fall
  back to the key itself, so English text works without a catalogue entry, but
  run `npm run i18n:extract` when adding a batch of new strings.
- Commit subjects are short, sentence-case, imperative-ish descriptions of the
  user-visible change ("Restore dashboard layout", "Editor modal correction").

## Printing

Printing is a real feature here (membership cards, member lists, receipts,
reports) and has two distinct mechanisms.

1. **In-page print** — `ngPrintContent` (`shared/directives/print-content.directive.ts`,
   a local fork of `ngx-print`). It opens a popup window, copies the app's
   `<style>` and `<link>` tags into it, and writes the `innerHTML` of the
   element named by `printSectionId`.
2. **Route-based print** — `PrintService.print({ url, options, params })`
   navigates the named `print` router outlet to a dedicated component under
   `src/app/print/`, which re-fetches the data at full page size.

Things that bite when working on printable output:

- **Canvas content is lost through `innerHTML`.** The fork replaces each canvas
  with an `<img>` snapshot (`toDataURL()`), carrying over the canvas's class and
  inline style. Anything that sizes the canvas via a *stylesheet* rule will not
  apply to that `<img>` — put the size on a wrapping element you own, or use
  `::ng-deep`, or set it inline.
- **Component style encapsulation.** `_ngcontent-*` attributes are only added to
  elements of components that have styles. Elements owned by third-party
  components (e.g. the `<canvas>` inside `<qr-code>`) and DOM created by the
  print directive have none, so scoped descendant selectors silently miss them.
- Use **mm units** for anything meant to come out at a physical size, so screen
  and paper agree.
- `profiles.component.scss` already declares `@page { size: A4; }`.

## Membership cards

`shared/components/profile-view/membership-card/` renders two layouts from one
component, chosen by the `layout` input:

- `horizontal` (default) — the original landscape card.
- `vertical` — 54mm × 85.6mm (a debit card on its short edge): a bold primary-
  colour header, the member photo overlapping the header/body boundary in a
  white ring, and a QR code at 27mm (~32% of card height) so it survives
  printing and lamination. Date of birth and nationality are omitted to make
  room.

The QR canvas is rendered at a much higher pixel resolution than it displays
(`size="480"`, `margin="2"`) and scaled down by CSS, which is what makes it
sharp on paper; `qrCodeStyle` is bound inline so the size survives the
canvas→`<img>` swap during printing.

The chosen layout lives on `OrganisationMemberService.cardLayout`, shared
between the list view (`organisation/memberships/profiles`) and the card modal.
In the list, vertical cards flow through `.vertical-card-grid` — a wrapping flex
row that fits 4 per row on large screens and 3 per row within the printable
width of A4 portrait (9 cards per sheet).

## Known rough edges

- `src/app/shared/shared.module.ts` is a large legacy aggregate module. Several
  feature modules still import it; prefer importing standalone components
  directly in new code.
- `e2e/` uses Protractor and is effectively unmaintained.
- Environment files contain committed test/sandbox keys (Paystack, TinyMCE).
  Don't add real secrets there.
