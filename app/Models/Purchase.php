<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Purchase extends Model
{
    // Payment Status Constants
    const PAYMENT_STATUS_PENDING = 0;
    const PAYMENT_STATUS_PARTIAL = 1;
    const PAYMENT_STATUS_PAID = 2;
    const PAYMENT_STATUS_DUE = 3;

    // Purchase Status Constants
    const STATUS_RECEIVED = 1;
    const STATUS_PENDING = 2;

    protected $fillable = [
        'warehouse_id',
        'supplier_id',
        'user_id',
        'date',
        'reference_no',
        'total_amount',
        'discount',
        'grand_total',
        'paid_amount',
        'payment_status',
        'status',
        'note',
        'include_expenses_in_product_cost',
    ];

    protected $casts = [
        'date' => 'date',
        'total_amount' => 'decimal:2',
        'discount' => 'decimal:2',
        'grand_total' => 'decimal:2',
        'paid_amount' => 'decimal:2',
        'payment_status' => 'integer',
        'status' => 'integer',
        'include_expenses_in_product_cost' => 'boolean',
    ];

    /**
     * Get the warehouse that owns the purchase.
     */
    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }

    /**
     * Get the supplier that owns the purchase.
     */
    public function supplier(): BelongsTo
    {
        return $this->belongsTo(Supplier::class);
    }

    /**
     * Get the user that owns the purchase.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the purchase items for the purchase.
     */
    public function items(): HasMany
    {
        return $this->hasMany(PurchaseItem::class);
    }

    /**
     * Get the expenses linked to the purchase.
     */
    public function expenses(): HasMany
    {
        return $this->hasMany(Expense::class);
    }

    /**
     * Purchase returns linked to this purchase (when recorded with purchase_id).
     */
    public function purchaseReturns(): HasMany
    {
        return $this->hasMany(ReturnTransaction::class, 'purchase_id')
            ->where('type', ReturnTransaction::TYPE_PURCHASE_RETURN);
    }

    /**
     * Get payment status label.
     */
    public function getPaymentStatusLabelAttribute(): string
    {
        return match ($this->payment_status) {
            self::PAYMENT_STATUS_PENDING => 'Pending',
            self::PAYMENT_STATUS_PARTIAL => 'Partial',
            self::PAYMENT_STATUS_PAID => 'Paid',
            self::PAYMENT_STATUS_DUE => 'Due',
            default => 'Unknown',
        };
    }

    /**
     * Get status label.
     */
    public function getStatusLabelAttribute(): string
    {
        return match ($this->status) {
            self::STATUS_RECEIVED => 'Received',
            self::STATUS_PENDING => 'Pending',
            default => 'Unknown',
        };
    }
}
