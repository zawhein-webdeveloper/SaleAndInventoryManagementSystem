<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReturnTransactionItem extends Model
{
    protected $fillable = [
        'return_transaction_id',
        'product_id',
        'quantity',
        'total',
    ];

    protected $casts = [
        'quantity' => 'integer',
        'total' => 'decimal:2',
    ];

    /**
     * Get the return transaction that owns the return transaction item.
     */
    public function returnTransaction(): BelongsTo
    {
        return $this->belongsTo(ReturnTransaction::class);
    }

    /**
     * Get the product that owns the return transaction item.
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
