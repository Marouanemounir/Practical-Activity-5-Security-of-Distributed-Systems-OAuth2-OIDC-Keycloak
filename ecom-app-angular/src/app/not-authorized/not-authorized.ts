import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-authorized',
  imports: [RouterLink],
  template: `
    <div class="alert alert-warning">
      <h5><i class="bi bi-slash-circle"></i> Access denied</h5>
      <p class="mb-2">Your account does not have the role required to open this page.</p>
      <a routerLink="/" class="btn btn-sm btn-outline-dark">Back to home</a>
    </div>
  `,
})
export class NotAuthorized {}
