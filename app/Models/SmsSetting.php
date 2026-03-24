<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SmsSetting extends Model
{
    protected $fillable = [
        'is_enabled',
        'default_provider',
        'default_country_code',
        'notify_low_stock',
        'notify_sales',
        'notify_purchases',
        'notify_expenses',
        'notify_payments',
        'admin_phones',
        'manager_phones',
        'low_stock_threshold',
    ];

    protected $casts = [
        'is_enabled' => 'boolean',
        'notify_low_stock' => 'boolean',
        'notify_sales' => 'boolean',
        'notify_purchases' => 'boolean',
        'notify_expenses' => 'boolean',
        'notify_payments' => 'boolean',
        'admin_phones' => 'array',
        'manager_phones' => 'array',
        'low_stock_threshold' => 'integer',
    ];

    /**
     * Get the singleton SMS settings instance
     */
    public static function getSettings(): self
    {
        return static::firstOrCreate([], [
            'is_enabled' => false,
            'default_provider' => 'twilio',
            'default_country_code' => '+1',
            'notify_low_stock' => true,
            'notify_sales' => false,
            'notify_purchases' => false,
            'notify_expenses' => false,
            'notify_payments' => false,
            'low_stock_threshold' => 10,
        ]);
    }

    /**
     * Get all recipient phone numbers
     */
    public function getAllRecipients(): array
    {
        $phones = [];

        if ($this->admin_phones) {
            $phones = array_merge($phones, $this->admin_phones);
        }

        if ($this->manager_phones) {
            $phones = array_merge($phones, $this->manager_phones);
        }

        return array_unique($phones);
    }
}
