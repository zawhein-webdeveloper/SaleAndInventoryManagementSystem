<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Warehouse extends Model
{
    protected $fillable = [
        'name',
        'phone',
        'address',
    ];

    /**
     * Get all users assigned to this warehouse.
     */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'user_warehouses')
            ->withPivot('is_default')
            ->withTimestamps();
    }

    /**
     * Get the products for the warehouse.
     */
    public function products(): BelongsToMany
    {
        return $this->belongsToMany(Product::class, 'product_warehouse')
            ->withPivot('quantity', 'discount_amount', 'discount_percent')
            ->withTimestamps();
    }

    /**
     * Get the purchases for the warehouse.
     */
    public function purchases(): HasMany
    {
        return $this->hasMany(Purchase::class);
    }

    /**
     * Get the sales for the warehouse.
     */
    public function sales(): HasMany
    {
        return $this->hasMany(Sale::class);
    }

    /**
     * Get the return transactions for the warehouse.
     */
    public function returnTransactions(): HasMany
    {
        return $this->hasMany(ReturnTransaction::class);
    }

    /**
     * Get the expenses for the warehouse.
     */
    public function expenses(): HasMany
    {
        return $this->hasMany(Expense::class);
    }
}
