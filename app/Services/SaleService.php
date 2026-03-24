<?php

namespace App\Services;

use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\Product;
use App\Models\ProductWarehouse;
use App\Models\Customer;
use App\Models\SalePayment;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class SaleService
{
    /**
     * Create a sale with items and update stock
     *
     * @param array $data
     * @return Sale
     * @throws \Exception
     */
    public function createSale(array $data): Sale
    {
        return DB::transaction(function () use ($data) {
            // Validate stock availability before processing
            $this->validateStockAvailability($data['warehouse_id'], $data['items']);

            // Calculate totals
            $totalAmount = 0;
            foreach ($data['items'] as $item) {
                $totalAmount += ($item['unit_price'] * $item['quantity']);
            }

            $discount = $data['discount'] ?? 0;
            $voucherDiscount = $data['voucher_discount'] ?? 0;
            $totalDiscount = $discount + $voucherDiscount;
            $grandTotal = $totalAmount - $totalDiscount;
            $paidAmount = $data['paid_amount'] ?? 0;

            // Determine payment status
            $paymentStatus = $this->calculatePaymentStatus($grandTotal, $paidAmount);

            // Create sale
            $sale = Sale::create([
                'warehouse_id' => $data['warehouse_id'],
                'customer_id' => $data['customer_id'] ?? null,
                'user_id' => $data['user_id'],
                'date' => $data['date'],
                'reference_no' => $data['reference_no'] ?? $this->generateReferenceNo(),
                'total_amount' => $totalAmount,
                'discount' => $totalDiscount,
                'grand_total' => $grandTotal,
                'paid_amount' => $paidAmount,
                'payment_status' => $paymentStatus,
                'payment_method' => $data['payment_method'] ?? null,
                'voucher_code' => $data['voucher_code'] ?? null,
                'note' => $data['note'] ?? null,
            ]);

            // Store initial payment as part of payment history (only if there is an upfront payment).
            if ((float) $paidAmount > 0 && isset($data['payment_method']) && $data['payment_method']) {
                SalePayment::create([
                    'sale_id' => $sale->id,
                    'payment_method' => (int) $data['payment_method'],
                    'amount' => (float) $paidAmount,
                ]);
            }

            // Create sale items and decrease stock
            foreach ($data['items'] as $itemData) {
                $this->createSaleItem($sale, $itemData);
            }

            // Update customer credit balance if credit sale and customer exists
            if ($paymentStatus !== Sale::PAYMENT_STATUS_PAID && !empty($data['customer_id'])) {
                $this->updateCustomerCreditBalance(
                    $data['customer_id'],
                    $grandTotal - $paidAmount
                );
            }

            // Send SMS notification if enabled
            $this->sendSaleSmsNotification($sale);

            // Reload sale with relationships
            return $sale->load(['items.product', 'warehouse', 'customer', 'user', 'payments']);
        });
    }

    /**
     * Send SMS notification for sale
     */
    protected function sendSaleSmsNotification(Sale $sale): void
    {
        try {
            $settings = \App\Models\SmsSetting::getSettings();
            
            if (!$settings->is_enabled || !$settings->notify_sales) {
                return;
            }

            $recipients = $settings->getAllRecipients();
            
            if (empty($recipients)) {
                return;
            }

            $smsService = app(\App\Services\SmsService::class);
            $message = $this->formatSaleSmsMessage($sale);

            foreach ($recipients as $phone) {
                $smsService->send($phone, $message);
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Failed to send sale SMS notification: ' . $e->getMessage());
        }
    }

    /**
     * Format sale SMS message
     */
    protected function formatSaleSmsMessage(Sale $sale): string
    {
        $customer = $sale->customer;
        $customerName = $customer ? $customer->name : 'Walk-in Customer';
        
        return sprintf(
            "✅ NEW SALE\n\n" .
            "Reference: %s\n" .
            "Customer: %s\n" .
            "Total: %s\n" .
            "Paid: %s\n" .
            "Due: %s\n" .
            "Date: %s",
            $sale->reference_no,
            $customerName,
            number_format($sale->grand_total, 2),
            number_format($sale->paid_amount, 2),
            number_format($sale->grand_total - $sale->paid_amount, 2),
            $sale->date->format('Y-m-d H:i')
        );
    }

    /**
     * Validate stock availability for all items
     *
     * @param int $warehouseId
     * @param array $items
     * @return void
     * @throws \Exception
     */
    protected function validateStockAvailability(int $warehouseId, array $items): void
    {
        foreach ($items as $item) {
            $productWarehouse = ProductWarehouse::where([
                'product_id' => $item['product_id'],
                'warehouse_id' => $warehouseId,
            ])->first();

            $availableStock = $productWarehouse ? $productWarehouse->quantity : 0;
            $requestedQuantity = $item['quantity'];

            if ($availableStock < $requestedQuantity) {
                $product = \App\Models\Product::find($item['product_id']);
                throw new \Exception(
                    "Insufficient stock for product '{$product->name}'. Available: {$availableStock}, Requested: {$requestedQuantity}"
                );
            }
        }
    }

    /**
     * Create a sale item and decrease stock
     *
     * @param Sale $sale
     * @param array $itemData
     * @return SaleItem
     */
    protected function createSaleItem(Sale $sale, array $itemData): SaleItem
    {
        $subTotal = $itemData['unit_price'] * $itemData['quantity'];

        $product = Product::find($itemData['product_id']);
        $costAtSale = $product ? (float) ($product->cost_price ?? 0) : 0;

        $saleItem = SaleItem::create([
            'sale_id' => $sale->id,
            'product_id' => $itemData['product_id'],
            'quantity' => $itemData['quantity'],
            'unit_price' => $itemData['unit_price'],
            'cost_price' => $costAtSale,
            'sub_total' => $subTotal,
        ]);

        // Decrease stock in warehouse
        $this->decreaseStock(
            $itemData['product_id'],
            $sale->warehouse_id,
            $itemData['quantity']
        );

        return $saleItem;
    }

    /**
     * Decrease stock for a product in a warehouse
     *
     * @param int $productId
     * @param int $warehouseId
     * @param int $quantity
     * @return void
     */
    public function decreaseStock(int $productId, int $warehouseId, int $quantity): void
    {
        $productWarehouse = ProductWarehouse::where([
            'product_id' => $productId,
            'warehouse_id' => $warehouseId,
        ])->first();

        if ($productWarehouse) {
            $productWarehouse->quantity = max(0, $productWarehouse->quantity - $quantity);
            $productWarehouse->save();
        }
    }

    /**
     * Increase stock for a product in a warehouse
     *
     * @param int $productId
     * @param int $warehouseId
     * @param int $quantity
     * @return void
     */
    public function increaseStock(int $productId, int $warehouseId, int $quantity): void
    {
        $productWarehouse = ProductWarehouse::firstOrNew([
            'product_id' => $productId,
            'warehouse_id' => $warehouseId,
        ]);

        $productWarehouse->quantity = ($productWarehouse->quantity ?? 0) + $quantity;
        $productWarehouse->save();
    }

    /**
     * Update customer credit balance
     *
     * @param int $customerId
     * @param float $amount
     * @return void
     */
    protected function updateCustomerCreditBalance(int $customerId, float $amount): void
    {
        $customer = Customer::findOrFail($customerId);
        $customer->balance = ($customer->balance ?? 0) + $amount;
        $customer->save();
    }

    /**
     * Calculate payment status based on amounts
     *
     * @param float $grandTotal
     * @param float $paidAmount
     * @return int
     */
    protected function calculatePaymentStatus(float $grandTotal, float $paidAmount): int
    {
        // Credit sale (no payment yet) should show as "Due" for POS receipts.
        if ($paidAmount <= 0) {
            return $grandTotal > 0 ? Sale::PAYMENT_STATUS_DUE : Sale::PAYMENT_STATUS_PENDING;
        }

        if ($paidAmount >= $grandTotal) {
            return Sale::PAYMENT_STATUS_PAID;
        }

        return Sale::PAYMENT_STATUS_PARTIAL;
    }

    /**
     * Repay due amount for an existing sale and update customer credit balance.
     *
     * @throws \Exception
     */
    public function repaySale(Sale $sale, float $amountToRepay, int $paymentMethod): Sale
    {
        return DB::transaction(function () use ($sale, $amountToRepay, $paymentMethod) {
            $sale->loadMissing(['customer', 'items.product', 'warehouse', 'user']);

            $grandTotal = (float) ($sale->grand_total ?? 0);
            $paidAmount = (float) ($sale->paid_amount ?? 0);
            $dueAmount = $grandTotal - $paidAmount;

            if ($dueAmount <= 0) {
                throw new \Exception('This sale has no due amount to repay.');
            }

            $amountToRepay = max(0, (float) $amountToRepay);
            if ($amountToRepay <= 0) {
                throw new \Exception('Repayment amount must be greater than 0.');
            }

            $amountToRepay = min($amountToRepay, $dueAmount);

            $sale->paid_amount = $paidAmount + $amountToRepay;
            $sale->payment_method = $paymentMethod;
            $sale->payment_status = $this->calculatePaymentStatus($grandTotal, (float) $sale->paid_amount);
            $sale->save();

            // Add repayment entry to payment history
            SalePayment::create([
                'sale_id' => $sale->id,
                'payment_method' => $paymentMethod,
                'amount' => (float) $amountToRepay,
            ]);

            // Decrease customer credit balance only when this sale belongs to a customer.
            if ($sale->customer_id) {
                $customer = Customer::findOrFail($sale->customer_id);
                $customer->balance = max(0, (float) ($customer->balance ?? 0) - $amountToRepay);
                $customer->save();
            }

            return $sale->load(['items.product', 'warehouse', 'customer', 'user', 'payments']);
        });
    }

    /**
     * Generate unique reference number
     *
     * @return string
     */
    protected function generateReferenceNo(): string
    {
        $prefix = 'SAL-';
        $date = date('Ymd');
        $lastSale = Sale::whereDate('created_at', today())
            ->orderBy('id', 'desc')
            ->first();

        if ($lastSale) {
            $lastRef = $lastSale->reference_no;
            $lastNumber = (int) substr($lastRef, -4);
            $newNumber = $lastNumber + 1;
        } else {
            $newNumber = 1;
        }

        return $prefix . $date . '-' . str_pad($newNumber, 4, '0', STR_PAD_LEFT);
    }

    /**
     * Delete sale and reverse stock changes
     *
     * @param Sale $sale
     * @return bool
     * @throws \Exception
     */
    public function deleteSale(Sale $sale): bool
    {
        return DB::transaction(function () use ($sale) {
            // Reverse stock changes
            foreach ($sale->items as $item) {
                $this->increaseStock(
                    $item->product_id,
                    $sale->warehouse_id,
                    $item->quantity
                );
            }

            // Reverse customer credit balance if credit sale and customer exists
            if ($sale->payment_status !== Sale::PAYMENT_STATUS_PAID && $sale->customer_id) {
                $amountToReverse = $sale->grand_total - $sale->paid_amount;
                $customer = $sale->customer;
                if ($customer) {
                    $customer->balance = max(0, $customer->balance - $amountToReverse);
                    $customer->save();
                }
            }

            // Delete sale (items will be deleted via cascade)
            return $sale->delete();
        });
    }

    /**
     * Get available stock for a product in a warehouse
     *
     * @param int $productId
     * @param int $warehouseId
     * @return int
     */
    public function getAvailableStock(int $productId, int $warehouseId): int
    {
        $productWarehouse = ProductWarehouse::where([
            'product_id' => $productId,
            'warehouse_id' => $warehouseId,
        ])->first();

        return $productWarehouse ? $productWarehouse->quantity : 0;
    }
}

