<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class DiscountCampaign extends Model
{
    protected $fillable = [
        'title',
        'discount_amount',
        'discount_percent',
        'start_time',
        'end_time',
        'is_active',
    ];

    protected $casts = [
        'discount_amount' => 'decimal:2',
        'discount_percent' => 'decimal:2',
        'start_time' => 'datetime',
        'end_time' => 'datetime',
        'is_active' => 'boolean',
    ];

    /**
     * Get the products for the discount campaign.
     */
    public function products(): BelongsToMany
    {
        return $this->belongsToMany(Product::class, 'discount_campaign_product')
            ->withTimestamps();
    }

    /**
     * Check if the discount campaign is currently active based on time.
     */
    public function isCurrentlyActive(): bool
    {
        if (!$this->is_active) {
            return false;
        }

        $now = now();
        return $now->gte($this->start_time) && $now->lte($this->end_time);
    }
}
