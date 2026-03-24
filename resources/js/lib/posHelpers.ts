import type { CreateSaleData, Sale } from '@/lib/saleService';
import type { ProductForCart, BuildSaleDataParams, BuildPreviewSaleParams } from '@/types/pos';

/** Compute unit price after optional percent or amount discount. */
export function computeFinalPrice(product: ProductForCart): number {
  if (product.discount_percent && product.discount_percent > 0) {
    return product.sale_price * (1 - product.discount_percent / 100);
  }
  if (product.discount_amount && product.discount_amount > 0) {
    return Math.max(0, product.sale_price - product.discount_amount);
  }
  return product.sale_price;
}

/** Build payload for saleService.create(). */
export function buildCreateSaleData(p: BuildSaleDataParams): CreateSaleData {
  return {
    warehouse_id: p.warehouseId,
    customer_id: p.customerId,
    date: new Date().toISOString().split('T')[0],
    discount: p.discount,
    voucher_code: p.voucherCode || undefined,
    voucher_discount: p.voucherDiscount,
    paid_amount: p.paidAmount,
    payment_method: p.paymentMethod,
    note: p.note || undefined,
    items: p.cartItems.map((item) => ({
      product_id: item.product_id,
      quantity: item.quantity,
      unit_price: item.unit_price,
    })),
  };
}

/** Build preview Sale for receipt before API returns. */
export function buildPreviewSale(p: BuildPreviewSaleParams): Sale {
  const subtotal = p.cartItems.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  const totalDiscount = p.discount + p.voucherDiscount;
  const grandTotal = Math.max(0, subtotal - totalDiscount);
  const paymentStatus = p.paidAmount >= grandTotal ? 2 : p.paidAmount > 0 ? 1 : 3;

  return {
    id: 0,
    warehouse_id: p.warehouseId,
    customer_id: p.customer?.id ?? null,
    user_id: p.userId,
    user: p.userName ? { id: p.userId, name: p.userName } : undefined,
    date: new Date().toISOString().split('T')[0],
    reference_no: 'PREVIEW',
    total_amount: subtotal,
    discount: totalDiscount,
    grand_total: grandTotal,
    paid_amount: p.paidAmount,
    payment_status: paymentStatus,
    payment_method: p.paymentMethod,
    note: p.note || undefined,
    items: p.cartItems,
    warehouse: p.warehouses.find((w) => w.id === p.warehouseId),
    customer: p.customer ?? undefined,
  };
}
