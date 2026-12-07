import { Product } from './product.model';

export interface ProductItem {
  id: number;
  productId: string;
  price: number;
  quantity: number;
  amount: number;
  product?: Product;
}

export interface Order {
  id: string;
  date: string;
  state: 'PENDING' | 'DELIVERED' | 'CANCELED';
  productItems: ProductItem[];
  total: number;
}
