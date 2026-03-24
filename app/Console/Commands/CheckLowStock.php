<?php

namespace App\Console\Commands;

use App\Models\Product;
use App\Models\ProductWarehouse;
use App\Models\SmsSetting;
use App\Services\SmsService;
use Illuminate\Console\Command;

class CheckLowStock extends Command
{
    protected $signature = 'sms:check-low-stock';
    protected $description = 'Check for low stock products and send SMS notifications';

    public function handle(SmsService $smsService): int
    {
        $settings = SmsSetting::getSettings();

        if (!$settings->is_enabled || !$settings->notify_low_stock) {
            $this->info('SMS notifications are disabled or low stock notifications are turned off.');
            return Command::SUCCESS;
        }

        $threshold = $settings->low_stock_threshold;
        $recipients = $settings->getAllRecipients();

        if (empty($recipients)) {
            $this->warn('No SMS recipients configured.');
            return Command::SUCCESS;
        }

        // Find products with low stock
        $lowStockProducts = ProductWarehouse::with(['product', 'warehouse'])
            ->whereHas('product', function ($query) use ($threshold) {
                $query->whereNotNull('alert_quantity')
                    ->whereColumn('product_warehouse.quantity', '<=', 'products.alert_quantity');
            })
            ->get();

        if ($lowStockProducts->isEmpty()) {
            $this->info('No low stock products found.');
            return Command::SUCCESS;
        }

        // Group by product for consolidated messages
        $grouped = $lowStockProducts->groupBy('product_id');

        $sentCount = 0;
        foreach ($grouped as $productId => $warehouses) {
            $product = $warehouses->first()->product;
            
            foreach ($warehouses as $productWarehouse) {
                $message = sprintf(
                    "⚠️ LOW STOCK ALERT\n\n" .
                    "Product: %s\n" .
                    "Code: %s\n" .
                    "Current Stock: %s\n" .
                    "Alert Quantity: %s\n" .
                    "Warehouse: %s\n\n" .
                    "Please restock soon!",
                    $product->name,
                    $product->code,
                    number_format($productWarehouse->quantity, 2),
                    $product->alert_quantity,
                    $productWarehouse->warehouse->name
                );

                foreach ($recipients as $phone) {
                    if ($smsService->send($phone, $message)) {
                        $sentCount++;
                    }
                }
            }
        }

        $this->info("Sent {$sentCount} low stock notification(s).");
        return Command::SUCCESS;
    }
}

