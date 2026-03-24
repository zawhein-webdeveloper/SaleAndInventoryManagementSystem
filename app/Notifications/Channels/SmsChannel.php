<?php

namespace App\Notifications\Channels;

use App\Services\SmsService;
use Illuminate\Notifications\Notification;

class SmsChannel
{
    protected SmsService $smsService;

    public function __construct(SmsService $smsService)
    {
        $this->smsService = $smsService;
    }

    /**
     * Send the given notification.
     */
    public function send($notifiable, Notification $notification): void
    {
        if (!method_exists($notification, 'toSms')) {
            return;
        }

        $message = $notification->toSms($notifiable);
        
        // For notifications, we can send to configured recipients instead of notifiable
        // This allows sending to admin/manager phones from settings
        if (is_string($notifiable) || (is_object($notifiable) && method_exists($notifiable, 'getAllRecipients'))) {
            // If notifiable is a phone number string or has getAllRecipients method
            $phone = is_string($notifiable) ? $notifiable : ($notifiable->phone ?? $notifiable->phone_number ?? null);
            
            if ($phone) {
                $this->smsService->send($phone, $message);
            }
        } else {
            // Try to get phone from notifiable object
            $phone = $notifiable->phone ?? $notifiable->phone_number ?? null;
            
            if ($phone) {
                $this->smsService->send($phone, $message);
            }
        }
    }
}

