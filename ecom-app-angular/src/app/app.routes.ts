import { Routes } from '@angular/router';
import { Home } from './home/home';
import { OrderDetails } from './order-details/order-details';
import { Orders } from './orders/orders';
import { NotAuthorized } from './not-authorized/not-authorized';
import { Products } from './products/products';
import { authGuard } from './security/auth.guard';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'products', component: Products, canActivate: [authGuard], data: { roles: ['USER'] } },
  { path: 'orders', component: Orders, canActivate: [authGuard], data: { roles: ['USER'] } },
  { path: 'orders/:id', component: OrderDetails, canActivate: [authGuard], data: { roles: ['USER'] } },
  { path: 'not-authorized', component: NotAuthorized },
];
