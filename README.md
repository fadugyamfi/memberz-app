## Creative

This project was generated with [Angular CLI](https://github.com/angular/angular-cli).

## Requirements

    Node 20+
    Angular 16+ (For Standalone Components)

## Payment Provider
* Paystack - https://dashboard.paystack.com/#/get-started

## Development server

Run `npm run start` for a dev server. Navigate to `http://localhost:4200/`. The app will automatically reload if you change any of the source files.

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Build

Run `npm run build` to build the project. The build artifacts will be stored in the `dist/` directory. Use the `--prod` flag for a production build.

## Generate Localization Files
Run `npm run i18n:extract` to extract the strings from the application that need to be localized, and update the content of the various localization files.

## Updating What's New Content
The portal sidebar reads content from `src/assets/data/whats-new.md`.

Use this format for each article:

```markdown
## Article title
Category: Product Update
Read Time: 3 min read
Published On: Apr 22, 2026

Short summary paragraph shown on the sidebar card.

Additional details shown in the "See all articles" modal.
```

Safe update checklist for product/content teams:
1. Keep the top `# What's New` heading and intro paragraph unchanged unless intentionally rewording page intro copy.
2. Add or edit articles using `##` headings only (one article per `##` section).
3. Keep metadata labels exactly as `Category:`, `Read Time:`, and `Published On:` for predictable parsing.
4. Put the most recent 3 articles first in the file. The sidebar displays the first 3 sections.
5. Preview markdown before merging and avoid raw HTML/scripts in the markdown file.
6. After editing, run `npm run build -- --skip-nx-cache` to confirm content renders without errors.

## Running unit tests

Run `npm run test` to execute the unit tests via [Karma](https://karma-runner.github.io).

## Running end-to-end tests

Run `ng e2e` to execute the end-to-end tests via [Protractor](http://www.protractortest.org/).

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI README](https://github.com/angular/angular-cli/blob/master/README.md).
