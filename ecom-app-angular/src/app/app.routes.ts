import { Routes } from '@angular/router';
import { Home } from './home/home';
import { NotAuthorized } from './not-authorized/not-authorized';
import { Products } from './products/products';
import { authGuard } from './security/auth.guard';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'products', component: Products, canActivate: [authGuard], data: { roles: ['USER'] } },
  { path: 'not-authorized', component: NotAuthorized },
];
