<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Supplier extends Model
{
    protected $fillable = [
        'name',
        'phone',
        'company_name',
        'address',
        'payable_balance',
    ];

    protected $casts = [
        'payable_balance' => 'decimal:2',
    ];

    /**
     * Get the purchases for the supplier.
     */
    public function purchases(): HasMany
    {
        return $this->hasMany(Purchase::class);
    }

    /**
     * Get the return transactions for the supplier.
     */
    public function returnTransactions(): HasMany
    {
        return $this->hasMany(ReturnTransaction::class);
    }
}
