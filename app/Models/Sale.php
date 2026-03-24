<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Sale extends Model
{
    // Payment Status Constants
    const PAYMENT_STATUS_PENDING = 0;
    const PAYMENT_STATUS_PARTIAL = 1;
    const PAYMENT_STATUS_PAID = 2;
    const PAYMENT_STATUS_DUE = 3;

    // Payment Method Constants
    const PAYMENT_METHOD_CASH = 1;
    const PAYMENT_METHOD_KPAY = 2;
    const PAYMENT_METHOD_WAVE = 3;
    const PAYMENT_METHOD_BANK = 4;

    protected $fillable = [
        'warehouse_id',
        'customer_id',
        'user_id',
        'date',
        'reference_no',
        'total_amount',
        'discount',
        'voucher_code',
        'grand_total',
        'paid_amount',
        'payment_status',
        'payment_method',
        'note',
    ];

    protected $casts = [
        'date' => 'date',
        'total_amount' => 'decimal:2',
        'discount' => 'decimal:2',
        'grand_total' => 'decimal:2',
        'paid_amount' => 'decimal:2',
        'payment_status' => 'integer',
        'payment_method' => 'integer',
    ];

    /**
     * Get the warehouse that owns the sale.
     */
    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }

    /**
     * Get the customer that owns the sale.
     */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /**
     * Get the user that owns the sale.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the sale items for the sale.
     */
    public function items(): HasMany
    {
        return $this->hasMany(SaleItem::class);
    }

    /**
     * Get payment history entries for the sale.
     */
    public function payments(): HasMany
    {
        return $this->hasMany(SalePayment::class);
    }

    /**
     * Sale returns linked to this sale (when recorded with sale_id).
     */
    public function saleReturns(): HasMany
    {
        return $this->hasMany(ReturnTransaction::class, 'sale_id')
            ->where('type', ReturnTransaction::TYPE_SALE_RETURN);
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
     * Get payment method label.
     */
    public function getPaymentMethodLabelAttribute(): string
    {
        return match ($this->payment_method) {
            self::PAYMENT_METHOD_CASH => 'Cash',
            self::PAYMENT_METHOD_KPAY => 'KPay',
            self::PAYMENT_METHOD_WAVE => 'Wave',
            self::PAYMENT_METHOD_BANK => 'Bank',
            default => 'Unknown',
        };
    }
}
