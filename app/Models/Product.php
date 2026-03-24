<?php

namespace App\Models;

use App\Services\FileUploadService;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Product Model
 *
 * PRICING:
 * - cost_price: The current cost per unit (single source of truth for product cost).
 *   Updated automatically by ProductPriceService when:
 *   1. Product is created or edited via ProductController
 *   2. Purchase is created/updated (includes allocated expenses if include_expenses_in_product_cost = true)
 *   3. Bulk price update via Excel import
 *
 * - sale_price: The current selling price per unit (single source of truth for product sale price).
 *   Updated via ProductPriceService in ProductController or bulk import.
 *
 * All price changes are logged to ProductPriceHistory via ProductPriceService.
 */
class Product extends Model
{
    protected $fillable = [
        'name',
        'code',
        'barcode',
        'category_id',
        'brand_id',
        'unit_id',
        'cost_price',
        'sale_price',
        'alert_quantity',
        'image',
        'description',
    ];

    protected $casts = [
        'cost_price' => 'decimal:2',
        'sale_price' => 'decimal:2',
        'alert_quantity' => 'integer',
    ];

    /**
     * Get the product's image.
     */
    protected function image(): Attribute
    {
        return Attribute::make(
            get: fn(?string $value) => FileUploadService::getFile($value, 'public'),
            set: fn(?string $value) => FileUploadService::extractPath($value, 'public'),
        );
    }

    /**
     * Get the category that owns the product.
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /**
     * Get the brand that owns the product.
     */
    public function brand(): BelongsTo
    {
        return $this->belongsTo(Brand::class);
    }

    /**
     * Get the unit that owns the product.
     */
    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }

    /**
     * Get the warehouses for the product.
     */
    public function warehouses(): BelongsToMany
    {
        return $this->belongsToMany(Warehouse::class, 'product_warehouse')
            ->withPivot('quantity', 'discount_amount', 'discount_percent')
            ->withTimestamps();
    }

    /**
     * Get the purchase items for the product.
     */
    public function purchaseItems(): HasMany
    {
        return $this->hasMany(PurchaseItem::class);
    }

    /**
     * Get the sale items for the product.
     */
    public function saleItems(): HasMany
    {
        return $this->hasMany(SaleItem::class);
    }

    /**
     * Get the return transaction items for the product.
     */
    public function returnTransactionItems(): HasMany
    {
        return $this->hasMany(ReturnTransactionItem::class);
    }

    /**
     * Get the price history for the product.
     */
    public function priceHistory(): HasMany
    {
        return $this->hasMany(ProductPriceHistory::class);
    }

    public function discountCampaigns(): BelongsToMany
    {
        return $this->belongsToMany(DiscountCampaign::class, 'discount_campaign_product')
            ->withTimestamps();
    }

    public function getActiveDiscountCampaign()
    {
        return $this->discountCampaigns()
            ->where('is_active', true)
            ->where('start_time', '<=', now())
            ->where('end_time', '>=', now())
            ->orderBy('created_at', 'desc')
            ->first();
    }
}
