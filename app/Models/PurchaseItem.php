<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * PurchaseItem Model
 *
 * PRICING:
 * - net_unit_cost: The cost per unit at purchase time (base cost, no expenses).
 * - total: quantity * net_unit_cost (base total).
 * - allocated_expense: Portion of purchase expenses allocated to this item.
 *
 * LANDED COST (for profit calculation):
 * When purchase.include_expenses_in_product_cost = true:
 *   Landed cost per unit = (total + allocated_expense) / quantity
 *   This value is used to update Product.cost_price.
 *
 * When purchase.include_expenses_in_product_cost = false:
 *   Expenses are recorded but Product.cost_price uses net_unit_cost only.
 *   Allocated expenses are still stored for reporting purposes.
 */
class PurchaseItem extends Model
{
    protected $fillable = [
        'purchase_id',
        'product_id',
        'quantity',
        'net_unit_cost',
        'total',
        'allocated_expense',
    ];

    protected $casts = [
        'quantity' => 'integer',
        'net_unit_cost' => 'decimal:2',
        'total' => 'decimal:2',
        'allocated_expense' => 'decimal:2',
    ];

    /**
     * Get the purchase that owns the purchase item.
     */
    public function purchase(): BelongsTo
    {
        return $this->belongsTo(Purchase::class);
    }

    /**
     * Get the product that owns the purchase item.
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
