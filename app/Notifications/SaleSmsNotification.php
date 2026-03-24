<?php

namespace App\Notifications;

use App\Models\Sale;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Notification;

class SaleSmsNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public Sale $sale
    ) {
    }

    /**
     * Get the notification's delivery channels.
     */
    public function via($notifiable): array
    {
        return ['sms'];
    }

    /**
     * Get the SMS representation of the notification.
     */
    public function toSms($notifiable): string
    {
        $customer = $this->sale->customer;
        $customerName = $customer ? $customer->name : 'Walk-in Customer';
        
        return sprintf(
            "✅ NEW SALE\n\n" .
            "Reference: %s\n" .
            "Customer: %s\n" .
            "Total: %s\n" .
            "Paid: %s\n" .
            "Due: %s\n" .
            "Date: %s",
            $this->sale->reference,
            $customerName,
            number_format($this->sale->grand_total, 2),
            number_format($this->sale->paid_amount, 2),
            number_format($this->sale->grand_total - $this->sale->paid_amount, 2),
            $this->sale->date->format('Y-m-d H:i')
        );
    }
}
