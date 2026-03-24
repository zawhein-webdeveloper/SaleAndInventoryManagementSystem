import type { SaleItem, Sale } from '@/lib/saleService';
import type { Customer } from '@/lib/customerService';
import type { Warehouse } from '@/lib/warehouseService';

/** Product shape for adding to POS cart (with optional campaign discount). */
export interface ProductForCart {
  id: number;
  name: string;
  code: string;
  sale_price: number;
  discount_amount?: number;
  discount_percent?: number;
}

/** Item sold in a transaction (for stock refresh). */
export interface SoldItem {
  product_id: number;
  quantity: number;
}

/** Params to build CreateSaleData payload. */
export interface BuildSaleDataParams {
  warehouseId: number;
  customerId: number | null;
  cartItems: SaleItem[];
  discount: number;
  voucherCode: string;
  voucherDiscount: number;
  paidAmount: number;
  paymentMethod: number | null;
  note?: string | null;
}

/** Params to build a preview Sale for receipt before API response. */
export interface BuildPreviewSaleParams {
  cartItems: SaleItem[];
  discount: number;
  voucherDiscount: number;
  paidAmount: number;
  paymentMethod: number | null;
  warehouseId: number;
  customer: Customer | null;
  userId: number;
  warehouses: Warehouse[];
  userName?: string;
  note?: string | null;
}
