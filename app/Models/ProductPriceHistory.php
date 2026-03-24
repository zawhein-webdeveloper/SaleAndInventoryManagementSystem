<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * ProductPriceHistory Model
 *
 * Tracks all changes to Product.cost_price and Product.sale_price.
 * Records are created exclusively via ProductPriceService to ensure
 * consistency and proper user attribution (changed_by).
 *
 * change_reason examples:
 * - "Initial price set on product creation"
 * - "Purchase PUR-00001" (cost updated from purchase)
 * - "Bulk price update via Excel import"
 * - User-provided reason when editing product
 */
class ProductPriceHistory extends Model
{
    use HasFactory;

    protected $table = 'product_price_history';

    protected $fillable = [
        'product_id',
        'old_cost_price',
        'new_cost_price',
        'old_sale_price',
        'new_sale_price',
        'changed_by',
        'change_reason',
    ];

    protected $casts = [
        'old_cost_price' => 'decimal:2',
        'new_cost_price' => 'decimal:2',
        'old_sale_price' => 'decimal:2',
        'new_sale_price' => 'decimal:2',
    ];

    /**
     * Get the product that owns the price history.
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    /**
     * Get the user who changed the price.
     */
    public function changedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }

    /**
     * Get the cost price change amount.
     */
    public function getCostPriceChangeAttribute(): float
    {
        if ($this->old_cost_price === null || $this->new_cost_price === null) {
            return 0;
        }
        return $this->new_cost_price - $this->old_cost_price;
    }

    /**
     * Get the sale price change amount.
     */
    public function getSalePriceChangeAttribute(): float
    {
        if ($this->old_sale_price === null || $this->new_sale_price === null) {
            return 0;
        }
        return $this->new_sale_price - $this->old_sale_price;
    }

    /**
     * Get the cost price change percentage.
     */
    public function getCostPriceChangePercentAttribute(): float
    {
        if ($this->old_cost_price === null || $this->old_cost_price == 0) {
            return 0;
        }
        return (($this->new_cost_price - $this->old_cost_price) / $this->old_cost_price) * 100;
    }

    /**
     * Get the sale price change percentage.
     */
    public function getSalePriceChangePercentAttribute(): float
    {
        if ($this->old_sale_price === null || $this->old_sale_price == 0) {
            return 0;
        }
        return (($this->new_sale_price - $this->old_sale_price) / $this->old_sale_price) * 100;
    }
}
