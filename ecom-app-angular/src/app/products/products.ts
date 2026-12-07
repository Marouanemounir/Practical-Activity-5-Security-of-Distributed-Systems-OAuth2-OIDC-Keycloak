import { CurrencyPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { Product } from '../models/product.model';
import { InventoryService } from '../services/inventory.service';

@Component({
  selector: 'app-products',
  imports: [CurrencyPipe],
  templateUrl: './products.html',
})
export class Products implements OnInit {
  private inventoryService = inject(InventoryService);
  products = signal<Product[]>([]);
  errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.inventoryService.getProducts().subscribe({
      next: (data) => this.products.set(data),
      error: (err) => this.errorMessage.set(`${err.status} ${err.statusText || err.message}`),
    });
  }
}
