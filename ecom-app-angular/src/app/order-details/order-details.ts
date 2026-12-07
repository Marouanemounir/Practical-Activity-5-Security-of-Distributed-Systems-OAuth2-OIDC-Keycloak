import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Order } from '../models/order.model';
import { OrderService } from '../services/order.service';

@Component({
  selector: 'app-order-details',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './order-details.html',
})
export class OrderDetails implements OnInit {
  private orderService = inject(OrderService);
  private route = inject(ActivatedRoute);
  order = signal<Order | null>(null);
  errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.orderService.getOrder(id).subscribe({
      next: (data) => this.order.set(data),
      error: (err) => this.errorMessage.set(`${err.status} ${err.statusText || err.message}`),
    });
  }
}
