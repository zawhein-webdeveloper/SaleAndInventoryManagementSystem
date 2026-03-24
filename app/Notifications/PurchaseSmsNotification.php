<?php

namespace App\Notifications;

use App\Models\Purchase;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Notification;

class PurchaseSmsNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public Purchase $purchase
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
        $supplier = $this->purchase->supplier;
        $supplierName = $supplier ? $supplier->name : 'Unknown Supplier';
        
        return sprintf(
            "📦 NEW PURCHASE\n\n" .
            "Reference: %s\n" .
            "Supplier: %s\n" .
            "Total: %s\n" .
            "Paid: %s\n" .
            "Payable: %s\n" .
            "Date: %s",
            $this->purchase->reference,
            $supplierName,
            number_format($this->purchase->grand_total, 2),
            number_format($this->purchase->paid_amount, 2),
            number_format($this->purchase->grand_total - $this->purchase->paid_amount, 2),
            $this->purchase->date->format('Y-m-d H:i')
        );
    }
}
