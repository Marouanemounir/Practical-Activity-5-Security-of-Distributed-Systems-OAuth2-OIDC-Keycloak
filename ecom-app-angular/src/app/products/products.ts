import { CurrencyPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import Keycloak from 'keycloak-js';
import { Product } from '../models/product.model';
import { InventoryService } from '../services/inventory.service';

@Component({
  selector: 'app-products',
  imports: [CurrencyPipe],
  templateUrl: './products.html',
})
export class Products implements OnInit {
  private inventoryService = inject(InventoryService);
  private keycloak = inject(Keycloak);
  isAdmin = this.keycloak.hasRealmRole('ADMIN');
  products = signal<Product[]>([]);
  errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.inventoryService.getProducts().subscribe({
      next: (data) => this.products.set(data),
      error: (err) => this.errorMessage.set(`${err.status} ${err.statusText || err.message}`),
    });
  }

  deleteProduct(product: Product): void {
    if (!confirm(`Delete ${product.name}?`)) return;
    this.inventoryService.deleteProduct(product.id).subscribe({
      next: () => this.loadProducts(),
      error: (err) => this.errorMessage.set(`${err.status} ${err.statusText || err.message}`),
    });
  }
}
