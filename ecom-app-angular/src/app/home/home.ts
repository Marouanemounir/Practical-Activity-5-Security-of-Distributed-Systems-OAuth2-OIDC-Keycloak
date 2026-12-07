import { Component } from '@angular/core';

@Component({
  selector: 'app-home',
  template: `
    <div class="p-5 mb-4 bg-body-tertiary rounded-3 border">
      <h1 class="display-6">E-commerce back-office</h1>
      <p class="lead mb-0">Angular front-end of a micro-service architecture secured with Keycloak (OAuth2 / OIDC).</p>
    </div>
  `,
})
export class Home {}
