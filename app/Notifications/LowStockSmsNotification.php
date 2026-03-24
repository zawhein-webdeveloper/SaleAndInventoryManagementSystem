<?php

namespace App\Notifications;

use App\Models\Product;
use App\Services\SmsService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Notification;

class LowStockSmsNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public Product $product,
        public float $currentStock,
        public int $warehouseId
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
        $warehouse = \App\Models\Warehouse::find($this->warehouseId);
        $warehouseName = $warehouse ? $warehouse->name : 'Unknown';
        
        return sprintf(
            "⚠️ LOW STOCK ALERT\n\n" .
            "Product: %s\n" .
            "Code: %s\n" .
            "Current Stock: %s\n" .
            "Alert Quantity: %s\n" .
            "Warehouse: %s\n\n" .
            "Please restock soon!",
            $this->product->name,
            $this->product->code,
            number_format($this->currentStock, 2),
            $this->product->alert_quantity,
            $warehouseName
        );
    }
}
