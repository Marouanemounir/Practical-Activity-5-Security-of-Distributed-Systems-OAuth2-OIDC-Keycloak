import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Order } from '../models/order.model';
import { OrderService } from '../services/order.service';

@Component({
  selector: 'app-orders',
  imports: [CurrencyPipe, DatePipe],
  templateUrl: './orders.html',
})
export class Orders implements OnInit {
  private orderService = inject(OrderService);
  private router = inject(Router);
  orders = signal<Order[]>([]);
  errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.orderService.getOrders().subscribe({
      next: (data) => this.orders.set(data),
      error: (err) => this.errorMessage.set(`${err.status} ${err.statusText || err.message}`),
    });
  }

  openOrder(order: Order): void {
    this.router.navigateByUrl(`/orders/${order.id}`);
  }
}
