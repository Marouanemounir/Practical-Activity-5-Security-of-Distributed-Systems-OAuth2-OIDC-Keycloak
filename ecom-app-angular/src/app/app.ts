import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import Keycloak, { KeycloakProfile } from 'keycloak-js';
import { KEYCLOAK_EVENT_SIGNAL, KeycloakEventType, typeEventArgs, ReadyArgs } from 'keycloak-angular';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private keycloak = inject(Keycloak);
  private keycloakSignal = inject(KEYCLOAK_EVENT_SIGNAL);

  authenticated = signal(false);
  profile = signal<KeycloakProfile | null>(null);
  roles = signal<string[]>([]);
  isAdmin = computed(() => this.roles().includes('ADMIN'));

  constructor() {
    effect(() => {
      const event = this.keycloakSignal();
      if (event.type === KeycloakEventType.Ready) {
        this.authenticated.set(typeEventArgs<ReadyArgs>(event.args));
        if (this.authenticated()) this.loadProfile();
      }
      if (event.type === KeycloakEventType.AuthLogout) {
        this.authenticated.set(false);
        this.profile.set(null);
        this.roles.set([]);
      }
    });
  }

  private async loadProfile() {
    this.profile.set(await this.keycloak.loadUserProfile());
    this.roles.set(this.keycloak.realmAccess?.roles ?? []);
  }

  hasRole(role: string): boolean {
    return this.roles().includes(role);
  }

  login() {
    this.keycloak.login({ redirectUri: window.location.href });
  }

  logout() {
    this.keycloak.logout({ redirectUri: window.location.origin });
  }
}
