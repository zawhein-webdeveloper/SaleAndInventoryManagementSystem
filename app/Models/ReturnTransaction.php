<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ReturnTransaction extends Model
{
    // Return Type Constants
    const TYPE_PURCHASE_RETURN = 1;
    const TYPE_SALE_RETURN = 2;

    protected $fillable = [
        'warehouse_id',
        'user_id',
        'type',
        'customer_id',
        'supplier_id',
        'sale_id',
        'purchase_id',
        'reference_no',
        'grand_total',
        'note',
    ];

    protected $casts = [
        'type' => 'integer',
        'grand_total' => 'decimal:2',
    ];

    /**
     * Get the warehouse that owns the return transaction.
     */
    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }

    /**
     * Get the user that owns the return transaction.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the customer that owns the return transaction.
     */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /**
     * Get the supplier that owns the return transaction.
     */
    public function supplier(): BelongsTo
    {
        return $this->belongsTo(Supplier::class);
    }

    /**
     * Original sale when this return is tied to a specific sale.
     */
    public function sale(): BelongsTo
    {
        return $this->belongsTo(Sale::class);
    }

    /**
     * Original purchase when this return is tied to a specific purchase.
     */
    public function purchase(): BelongsTo
    {
        return $this->belongsTo(Purchase::class);
    }

    /**
     * Get the return transaction items for the return transaction.
     */
    public function items(): HasMany
    {
        return $this->hasMany(ReturnTransactionItem::class);
    }

    /**
     * Get return type label.
     */
    public function getTypeLabelAttribute(): string
    {
        return match ($this->type) {
            self::TYPE_PURCHASE_RETURN => 'Purchase Return',
            self::TYPE_SALE_RETURN => 'Sale Return',
            default => 'Unknown',
        };
    }

    /**
     * Check if this is a purchase return.
     */
    public function isPurchaseReturn(): bool
    {
        return $this->type === self::TYPE_PURCHASE_RETURN;
    }

    /**
     * Check if this is a sale return.
     */
    public function isSaleReturn(): bool
    {
        return $this->type === self::TYPE_SALE_RETURN;
    }
}
