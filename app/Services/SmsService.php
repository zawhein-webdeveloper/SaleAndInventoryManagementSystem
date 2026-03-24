<?php

namespace App\Services;

use App\Models\SmsLog;
use App\Models\SmsSetting;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Exception;

class SmsService
{
    protected string $provider;
    protected array $config;

    public function __construct()
    {
        $this->provider = config('sms.default_provider', 'twilio');
        $this->config = config("sms.providers.{$this->provider}", []);
    }

    /**
     * Send SMS to a single recipient
     */
    public function send(string $to, string $message, ?string $provider = null): bool
    {
        $provider = $provider ?? $this->provider;
        $config = $provider ? config("sms.providers.{$provider}", []) : $this->config;

        // Validate phone number
        $to = $this->formatPhoneNumber($to);
        if (!$this->isValidPhoneNumber($to)) {
            Log::error("SMS Service: Invalid phone number format", ['to' => $to]);
            return false;
        }

        // Check if SMS is enabled
        $settings = SmsSetting::first();
        if (!$settings || !$settings->is_enabled) {
            Log::info("SMS Service: SMS notifications are disabled");
            return false;
        }

        try {
            $result = match ($provider) {
                'twilio' => $this->sendViaTwilio($to, $message, $config),
                'nexmo' => $this->sendViaNexmo($to, $message, $config),
                'vonage' => $this->sendViaVonage($to, $message, $config),
                'messagebird' => $this->sendViaMessageBird($to, $message, $config),
                'custom' => $this->sendViaCustom($to, $message, $config),
                default => throw new Exception("Unsupported SMS provider: {$provider}"),
            };

            // Log the SMS
            $this->logSms($to, $message, $provider, $result['success'], $result['message_id'] ?? null, $result['error'] ?? null);

            return $result['success'];
        } catch (Exception $e) {
            Log::error("SMS Service Error: {$e->getMessage()}", [
                'provider' => $provider,
                'to' => $to,
                'error' => $e->getMessage(),
            ]);

            $this->logSms($to, $message, $provider, false, null, $e->getMessage());

            return false;
        }
    }

    /**
     * Send SMS to multiple recipients
     */
    public function sendBulk(array $recipients, string $message, ?string $provider = null): array
    {
        $results = [];
        foreach ($recipients as $recipient) {
            $results[$recipient] = $this->send($recipient, $message, $provider);
        }
        return $results;
    }

    /**
     * Send SMS via Twilio
     */
    protected function sendViaTwilio(string $to, string $message, array $config): array
    {
        $accountSid = $config['account_sid'] ?? env('TWILIO_ACCOUNT_SID');
        $authToken = $config['auth_token'] ?? env('TWILIO_AUTH_TOKEN');
        $from = $config['from'] ?? env('TWILIO_FROM');

        if (!$accountSid || !$authToken || !$from) {
            throw new Exception('Twilio credentials not configured');
        }

        $response = Http::withBasicAuth($accountSid, $authToken)
            ->asForm()
            ->post("https://api.twilio.com/2010-04-01/Accounts/{$accountSid}/Messages.json", [
                'From' => $from,
                'To' => $to,
                'Body' => $message,
            ]);

        if ($response->successful()) {
            $data = $response->json();
            return [
                'success' => true,
                'message_id' => $data['sid'] ?? null,
            ];
        }

        return [
            'success' => false,
            'error' => $response->json()['message'] ?? 'Unknown error',
        ];
    }

    /**
     * Send SMS via Nexmo (now Vonage)
     */
    protected function sendViaNexmo(string $to, string $message, array $config): array
    {
        $apiKey = $config['api_key'] ?? env('NEXMO_API_KEY');
        $apiSecret = $config['api_secret'] ?? env('NEXMO_API_SECRET');
        $from = $config['from'] ?? env('NEXMO_FROM');

        if (!$apiKey || !$apiSecret || !$from) {
            throw new Exception('Nexmo credentials not configured');
        }

        $response = Http::post('https://rest.nexmo.com/sms/json', [
            'api_key' => $apiKey,
            'api_secret' => $apiSecret,
            'from' => $from,
            'to' => $to,
            'text' => $message,
        ]);

        if ($response->successful()) {
            $data = $response->json();
            $messageData = $data['messages'][0] ?? null;

            if ($messageData && $messageData['status'] == '0') {
                return [
                    'success' => true,
                    'message_id' => $messageData['message-id'] ?? null,
                ];
            }

            return [
                'success' => false,
                'error' => $messageData['error-text'] ?? 'Unknown error',
            ];
        }

        return [
            'success' => false,
            'error' => 'Failed to connect to Nexmo API',
        ];
    }

    /**
     * Send SMS via Vonage (new Nexmo)
     */
    protected function sendViaVonage(string $to, string $message, array $config): array
    {
        $apiKey = $config['api_key'] ?? env('VONAGE_API_KEY');
        $apiSecret = $config['api_secret'] ?? env('VONAGE_API_SECRET');
        $from = $config['from'] ?? env('VONAGE_FROM');

        if (!$apiKey || !$apiSecret || !$from) {
            throw new Exception('Vonage credentials not configured');
        }

        $response = Http::withBasicAuth($apiKey, $apiSecret)
            ->post('https://rest.nexmo.com/sms/json', [
                'from' => $from,
                'to' => $to,
                'text' => $message,
            ]);

        if ($response->successful()) {
            $data = $response->json();
            $messageData = $data['messages'][0] ?? null;

            if ($messageData && $messageData['status'] == '0') {
                return [
                    'success' => true,
                    'message_id' => $messageData['message-id'] ?? null,
                ];
            }

            return [
                'success' => false,
                'error' => $messageData['error-text'] ?? 'Unknown error',
            ];
        }

        return [
            'success' => false,
            'error' => 'Failed to connect to Vonage API',
        ];
    }

    /**
     * Send SMS via MessageBird
     */
    protected function sendViaMessageBird(string $to, string $message, array $config): array
    {
        $apiKey = $config['api_key'] ?? env('MESSAGEBIRD_API_KEY');
        $from = $config['from'] ?? env('MESSAGEBIRD_FROM');

        if (!$apiKey || !$from) {
            throw new Exception('MessageBird credentials not configured');
        }

        $response = Http::withHeaders([
            'Authorization' => "AccessKey {$apiKey}",
        ])->post('https://rest.messagebird.com/messages', [
            'originator' => $from,
            'recipients' => $to,
            'body' => $message,
        ]);

        if ($response->successful()) {
            $data = $response->json();
            return [
                'success' => true,
                'message_id' => $data['id'] ?? null,
            ];
        }

        return [
            'success' => false,
            'error' => $response->json()['errors'][0]['description'] ?? 'Unknown error',
        ];
    }

    /**
     * Send SMS via Custom API
     */
    protected function sendViaCustom(string $to, string $message, array $config): array
    {
        $url = $config['url'] ?? env('SMS_CUSTOM_URL');
        $method = strtoupper($config['method'] ?? 'POST');
        $headers = $config['headers'] ?? [];
        $body = $config['body_template'] ?? null;

        if (!$url) {
            throw new Exception('Custom SMS API URL not configured');
        }

        // Replace placeholders in body template
        if ($body) {
            $body = str_replace(['{to}', '{message}'], [$to, $message], $body);
        } else {
            $body = ['to' => $to, 'message' => $message];
        }

        $request = Http::withHeaders($headers);

        $response = match ($method) {
            'GET' => $request->get($url, $body),
            'POST' => $request->post($url, $body),
            'PUT' => $request->put($url, $body),
            default => throw new Exception("Unsupported HTTP method: {$method}"),
        };

        if ($response->successful()) {
            return [
                'success' => true,
                'message_id' => $response->json()['id'] ?? null,
            ];
        }

        return [
            'success' => false,
            'error' => $response->json()['error'] ?? 'Unknown error',
        ];
    }

    /**
     * Format phone number to international format
     */
    protected function formatPhoneNumber(string $phone): string
    {
        // Remove all non-numeric characters
        $phone = preg_replace('/[^0-9+]/', '', $phone);

        // Add country code if not present (default to +1 for US)
        if (!str_starts_with($phone, '+')) {
            $defaultCountryCode = config('sms.default_country_code', '+1');
            $phone = $defaultCountryCode . ltrim($phone, '0');
        }

        return $phone;
    }

    /**
     * Validate phone number format
     */
    protected function isValidPhoneNumber(string $phone): bool
    {
        // Basic validation: should start with + and have 10-15 digits
        return preg_match('/^\+[1-9]\d{9,14}$/', $phone) === 1;
    }

    /**
     * Log SMS to database
     */
    protected function logSms(string $to, string $message, string $provider, bool $success, ?string $messageId, ?string $error): void
    {
        try {
            SmsLog::create([
                'to' => $to,
                'message' => $message,
                'provider' => $provider,
                'status' => $success ? 'sent' : 'failed',
                'message_id' => $messageId,
                'error' => $error,
            ]);
        } catch (Exception $e) {
            Log::error("Failed to log SMS: {$e->getMessage()}");
        }
    }

    /**
     * Get SMS balance/credits (if supported by provider)
     */
    public function getBalance(?string $provider = null): ?array
    {
        $provider = $provider ?? $this->provider;
        $config = config("sms.providers.{$provider}", []);

        try {
            return match ($provider) {
                'twilio' => $this->getTwilioBalance($config),
                'nexmo', 'vonage' => $this->getVonageBalance($config),
                default => null,
            };
        } catch (Exception $e) {
            Log::error("Failed to get SMS balance: {$e->getMessage()}");
            return null;
        }
    }

    protected function getTwilioBalance(array $config): ?array
    {
        $accountSid = $config['account_sid'] ?? env('TWILIO_ACCOUNT_SID');
        $authToken = $config['auth_token'] ?? env('TWILIO_AUTH_TOKEN');

        if (!$accountSid || !$authToken) {
            return null;
        }

        $response = Http::withBasicAuth($accountSid, $authToken)
            ->get("https://api.twilio.com/2010-04-01/Accounts/{$accountSid}/Balance.json");

        if ($response->successful()) {
            $data = $response->json();
            return [
                'balance' => $data['balance'] ?? null,
                'currency' => $data['currency'] ?? 'MMK',
            ];
        }

        return null;
    }

    protected function getVonageBalance(array $config): ?array
    {
        $apiKey = $config['api_key'] ?? env('VONAGE_API_KEY');
        $apiSecret = $config['api_secret'] ?? env('VONAGE_API_SECRET');

        if (!$apiKey || !$apiSecret) {
            return null;
        }

        $response = Http::withBasicAuth($apiKey, $apiSecret)
            ->get('https://rest.nexmo.com/account/get-balance');

        if ($response->successful()) {
            $data = $response->json();
            return [
                'balance' => $data['value'] ?? null,
                'currency' => 'EUR',
            ];
        }

        return null;
    }
}
