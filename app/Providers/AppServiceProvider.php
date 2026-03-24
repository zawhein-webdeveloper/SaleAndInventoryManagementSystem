<?php

namespace App\Providers;

use App\Services\SmsService;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\ServiceProvider;
use App\Notifications\Channels\SmsChannel;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // Register SMS channel
        $this->app->make('Illuminate\Notifications\ChannelManager')
            ->extend('sms', function ($app) {
                return new SmsChannel(
                    $app->make(SmsService::class)
                );
            });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Schema::defaultStringLength(200);
        if (config('app.env') === 'production') {
            if (function_exists('header_remove')) {
                header_remove('X-Powered-By');
            }
        }
    }
}
