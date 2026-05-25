import { BrowserModule } from '@angular/platform-browser';
import { NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
// import { SharedModule } from './shared/shared.module';
// import { DragulaModule } from 'ng2-dragula';
import { AppRoutingModule } from './app-routing.module';
import { TranslateLoader, TranslateModule } from '@ngx-translate/core';
import { TranslateHttpLoader } from '@ngx-translate/http-loader';
import { HttpClient, HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { AppComponent } from './app.component';
import { ToastrModule } from 'ngx-toastr';
import { provideDaterangepickerLocale } from 'ngx-daterangepicker-bootstrap';

import { UserLoggedInGuard } from './shared/guard/user-logged-in.guard';
import { SecureInnerPagesGuard } from './shared/guard/SecureInnerPagesGuard.guard';

import { environment } from '../environments/environment';
// import { SlydepayModule } from 'slydepay-angular';
import { LoaderComponent } from './shared/components/loader/loader.component';

import { AvatarModule, AvatarSource } from 'ngx-avatars';
import { OrganisationInterceptor } from './shared/services/interceptors/organisation-interceptor.service';
import { RequestErrorHandler } from './shared/services/interceptors/request-error-handler.service';
import { RequestInterceptor } from './shared/services/interceptors/request-interceptor.service';
import { MarkdownModule } from 'ngx-markdown';
const avatarSourcesOrder = [AvatarSource.CUSTOM, AvatarSource.INITIALS];

// AoT requires an exported function for factories
export function HttpLoaderFactory(http: HttpClient) {
   return new TranslateHttpLoader(http, './assets/i18n/', '.json');
}

@NgModule({ declarations: [AppComponent],
    bootstrap: [AppComponent], imports: [
        BrowserModule,
        FormsModule,
        ReactiveFormsModule,
        BrowserAnimationsModule,
        // SharedModule,
        AppRoutingModule,
        // DragulaModule.forRoot(),
        AvatarModule.forRoot({
            sourcePriorityOrder: avatarSourcesOrder
        }),
        ToastrModule.forRoot({
            preventDuplicates: true
        }),
        TranslateModule.forRoot({
            loader: {
                provide: TranslateLoader,
                useFactory: HttpLoaderFactory,
                deps: [HttpClient]
            },
        }),
        MarkdownModule.forRoot(),
        LoaderComponent
    ], providers: [
        UserLoggedInGuard,
        SecureInnerPagesGuard,
        // error handling
        RequestErrorHandler,
        { provide: HTTP_INTERCEPTORS, useClass: RequestInterceptor, multi: true },
        // appending organisation_id to requests
        { provide: HTTP_INTERCEPTORS, useClass: OrganisationInterceptor, multi: true },
        provideHttpClient(withInterceptorsFromDi()),
        provideDaterangepickerLocale(),
    ] })
export class AppModule { }
