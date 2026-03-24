<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

class AppSetting extends Model
{
    protected $fillable = [
        'currency',
        'currency_symbol',
        'date_format',
        'time_format',
        'timezone',
    ];

    protected $casts = [
        'currency' => 'string',
        'currency_symbol' => 'string',
        'date_format' => 'string',
        'time_format' => 'string',
        'timezone' => 'string',
    ];

    const CACHE_KEY = 'app_settings';
    const CACHE_DURATION = 60 * 24;

    public static function getSettings(): self
    {
        return Cache::remember(self::CACHE_KEY, now()->addMinutes(self::CACHE_DURATION), function () {
            return static::firstOrCreate([], [
                'currency' => 'MMK',
                'currency_symbol' => 'K',
                'date_format' => 'Y-m-d',
                'time_format' => '24',
                'timezone' => 'Asia/Yangon',
            ]);
        });
    }

    public static function clearCache(): void
    {
        Cache::forget(self::CACHE_KEY);
    }

    public function updateSettings(array $attributes): bool
    {
        $result = $this->update($attributes);
        self::clearCache();
        return $result;
    }
}
