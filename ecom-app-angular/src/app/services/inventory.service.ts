import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Product } from '../models/product.model';

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private http = inject(HttpClient);

  getProducts(): Observable<Product[]> {
    return this.http.get<Product[]>(`${environment.inventoryServiceUrl}/products`);
  }

  deleteProduct(id: string): Observable<void> {
    return this.http.delete<void>(`${environment.inventoryServiceUrl}/products/${id}`);
  }
}
