<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Default SMS Provider
    |--------------------------------------------------------------------------
    |
    | This option controls the default SMS provider that will be used when
    | sending SMS notifications. You may set this to any of the providers
    | defined in the "providers" configuration array below.
    |
    */

    'default_provider' => env('SMS_DEFAULT_PROVIDER', 'twilio'),

    /*
    |--------------------------------------------------------------------------
    | Default Country Code
    |--------------------------------------------------------------------------
    |
    | This option controls the default country code that will be prepended
    | to phone numbers when they don't include a country code.
    |
    */

    'default_country_code' => env('SMS_DEFAULT_COUNTRY_CODE', '+1'),

    /*
    |--------------------------------------------------------------------------
    | SMS Providers
    |--------------------------------------------------------------------------
    |
    | Here you may configure the settings for each SMS provider that is
    | available to your application. You may add additional providers
    | or modify existing ones as needed.
    |
    */

    'providers' => [
        'twilio' => [
            'account_sid' => env('TWILIO_ACCOUNT_SID'),
            'auth_token' => env('TWILIO_AUTH_TOKEN'),
            'from' => env('TWILIO_FROM'),
        ],

        'nexmo' => [
            'api_key' => env('NEXMO_API_KEY'),
            'api_secret' => env('NEXMO_API_SECRET'),
            'from' => env('NEXMO_FROM'),
        ],

        'vonage' => [
            'api_key' => env('VONAGE_API_KEY'),
            'api_secret' => env('VONAGE_API_SECRET'),
            'from' => env('VONAGE_FROM'),
        ],

        'messagebird' => [
            'api_key' => env('MESSAGEBIRD_API_KEY'),
            'from' => env('MESSAGEBIRD_FROM'),
        ],

        'custom' => [
            'url' => env('SMS_CUSTOM_URL'),
            'method' => env('SMS_CUSTOM_METHOD', 'POST'),
            'headers' => [
                'Authorization' => 'Bearer ' . env('SMS_CUSTOM_TOKEN'),
                'Content-Type' => 'application/json',
            ],
            'body_template' => json_encode([
                'to' => '{to}',
                'message' => '{message}',
            ]),
        ],
    ],
];

