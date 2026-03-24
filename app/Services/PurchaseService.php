<?php

namespace App\Services;

use App\Models\Purchase;
use App\Models\PurchaseItem;
use App\Models\Product;
use App\Models\ProductWarehouse;
use App\Models\Expense;
use App\Models\Supplier;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class PurchaseService
{
    protected ProductPriceService $productPriceService;

    public function __construct(ProductPriceService $productPriceService)
    {
        $this->productPriceService = $productPriceService;
    }

    /**
     * Create a purchase with items and update stock
     *
     * @param array $data
     * @return Purchase
     * @throws \Exception
     */
    public function createPurchase(array $data): Purchase
    {
        return DB::transaction(function () use ($data) {
            // Calculate totals
            $totalAmount = 0;
            foreach ($data['items'] as $item) {
                $totalAmount += ($item['net_unit_cost'] * $item['quantity']);
            }

            $discount = $data['discount'] ?? 0;
            $grandTotal = $totalAmount - $discount;
            $paidAmount = $data['paid_amount'] ?? 0;

            // Determine payment status
            $paymentStatus = $this->calculatePaymentStatus($grandTotal, $paidAmount);

            // Create purchase
            $purchase = Purchase::create([
                'warehouse_id' => $data['warehouse_id'],
                'supplier_id' => $data['supplier_id'],
                'user_id' => $data['user_id'],
                'date' => $data['date'],
                'reference_no' => $data['reference_no'] ?? $this->generateReferenceNo(),
                'total_amount' => $totalAmount,
                'discount' => $discount,
                'grand_total' => $grandTotal,
                'paid_amount' => $paidAmount,
                'payment_status' => $paymentStatus,
                'status' => $data['status'] ?? Purchase::STATUS_RECEIVED,
                'note' => $data['note'] ?? null,
                'include_expenses_in_product_cost' => $data['include_expenses_in_product_cost'] ?? true,
            ]);

            // Create purchase items and update stock
            foreach ($data['items'] as $itemData) {
                $this->createPurchaseItem($purchase, $itemData);
            }

            // Create linked expenses and prepare allocation: purchase-level (product_id null) vs product-level (product_id set)
            $purchaseLevelTotal = 0.0;
            $productExpenseTotals = [];

            if (!empty($data['expenses'])) {
                foreach ($data['expenses'] as $expenseData) {
                    $amount = (float) ($expenseData['amount'] ?? 0);
                    if ($amount <= 0) {
                        continue;
                    }

                    $productId = !empty($expenseData['product_id']) ? (int) $expenseData['product_id'] : null;

                    Expense::create([
                        'warehouse_id' => $data['warehouse_id'],
                        'expense_category_id' => $expenseData['expense_category_id'],
                        'purchase_id' => $purchase->id,
                        'product_id' => $productId,
                        'user_id' => $data['user_id'],
                        'amount' => $amount,
                        'date' => $data['date'],
                        'note' => $expenseData['note'] ?? 'Linked to purchase ' . $purchase->reference_no,
                    ]);

                    if ($productId !== null) {
                        $productExpenseTotals[$productId] = ($productExpenseTotals[$productId] ?? 0) + $amount;
                    } else {
                        $purchaseLevelTotal += $amount;
                    }
                }
            }

            // Allocate expenses: first purchase-level (all items), then product-level (add to targeted items)
            if (($purchaseLevelTotal > 0 || !empty($productExpenseTotals)) && $totalAmount > 0) {
                if ($purchaseLevelTotal > 0) {
                    $this->allocateExpensesAcrossAllItems($purchase, $totalAmount, $purchaseLevelTotal);
                } else {
                    $this->resetAllocatedExpenses($purchase);
                }
                if (!empty($productExpenseTotals)) {
                    $this->addProductExpensesToItems($purchase, $productExpenseTotals);
                }
            }

            $this->updateProductCostFromPurchase($purchase, $data['user_id'], $data['items'] ?? []);

            // Update supplier payable balance if credit purchase
            if ($paymentStatus !== Purchase::PAYMENT_STATUS_PAID) {
                $this->updateSupplierPayableBalance(
                    $data['supplier_id'],
                    $grandTotal - $paidAmount
                );
            }

            // Send SMS notification if enabled
            $this->sendPurchaseSmsNotification($purchase);

            // Reload purchase with relationships
            return $purchase->load(['items.product', 'warehouse', 'supplier', 'user', 'expenses.expenseCategory']);
        });
    }

    /**
     * Send SMS notification for purchase
     */
    protected function sendPurchaseSmsNotification(Purchase $purchase): void
    {
        try {
            $settings = \App\Models\SmsSetting::getSettings();
            
            if (!$settings->is_enabled || !$settings->notify_purchases) {
                return;
            }

            $recipients = $settings->getAllRecipients();
            
            if (empty($recipients)) {
                return;
            }

            $smsService = app(\App\Services\SmsService::class);
            $message = $this->formatPurchaseSmsMessage($purchase);

            foreach ($recipients as $phone) {
                $smsService->send($phone, $message);
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Failed to send purchase SMS notification: ' . $e->getMessage());
        }
    }

    /**
     * Format purchase SMS message
     */
    protected function formatPurchaseSmsMessage(Purchase $purchase): string
    {
        $supplier = $purchase->supplier;
        $supplierName = $supplier ? $supplier->name : 'Unknown Supplier';
        
        return sprintf(
            "📦 NEW PURCHASE\n\n" .
            "Reference: %s\n" .
            "Supplier: %s\n" .
            "Total: %s\n" .
            "Paid: %s\n" .
            "Payable: %s\n" .
            "Date: %s",
            $purchase->reference_no,
            $supplierName,
            number_format($purchase->grand_total, 2),
            number_format($purchase->paid_amount, 2),
            number_format($purchase->grand_total - $purchase->paid_amount, 2),
            $purchase->date->format('Y-m-d H:i')
        );
    }

    /**
     * Create a purchase item and update stock
     *
     * @param Purchase $purchase
     * @param array $itemData
     * @return PurchaseItem
     */
    protected function createPurchaseItem(Purchase $purchase, array $itemData): PurchaseItem
    {
        $total = $itemData['net_unit_cost'] * $itemData['quantity'];

        $purchaseItem = PurchaseItem::create([
            'purchase_id' => $purchase->id,
            'product_id' => $itemData['product_id'],
            'quantity' => $itemData['quantity'],
            'net_unit_cost' => $itemData['net_unit_cost'],
            'total' => $total,
        ]);

        // Update stock in warehouse
        if ($purchase->status === Purchase::STATUS_RECEIVED) {
            $this->increaseStock(
                $itemData['product_id'],
                $purchase->warehouse_id,
                $itemData['quantity']
            );
        }

        return $purchaseItem;
    }

    /**
     * Reset allocated_expense to zero for all purchase items.
     */
    protected function resetAllocatedExpenses(Purchase $purchase): void
    {
        $purchase->items()->update(['allocated_expense' => 0]);
    }

    /**
     * Allocate total expenses across all items proportionally by item total.
     */
    protected function allocateExpensesAcrossAllItems(Purchase $purchase, float $totalProductCost, float $totalExpenses): void
    {
        $items = $purchase->items()->get();
        foreach ($items as $item) {
            $itemTotal = (float) $item->total;
            $allocationRatio = $totalProductCost > 0 ? ($itemTotal / $totalProductCost) : 0;
            $allocatedExpense = round($totalExpenses * $allocationRatio, 2);
            $item->update(['allocated_expense' => $allocatedExpense]);
        }
    }

    /**
     * Add product-specific expenses to items (adds to existing allocated_expense).
     * Allocates by quantity (multiply by count), not by cost ratio.
     */
    protected function addProductExpensesToItems(Purchase $purchase, array $productExpenseTotals): void
    {
        $items = $purchase->items()->get();

        foreach ($productExpenseTotals as $productId => $expenseTotal) {
            $productItems = $items->where('product_id', (int) $productId);
            if ($productItems->isEmpty()) {
                continue;
            }

            $totalQty = (int) $productItems->sum('quantity');
            foreach ($productItems as $item) {
                $qty = (int) $item->quantity;
                $allocationRatio = $totalQty > 0 ? ($qty / $totalQty) : 0;
                $additionalExpense = round(((float) $expenseTotal) * $allocationRatio, 2);
                $currentAllocated = (float) ($item->allocated_expense ?? 0);
                $item->update(['allocated_expense' => round($currentAllocated + $additionalExpense, 2)]);
            }
        }
    }

    /**
     * Update product cost_price (and optional sale_price) from purchase.
     *
     * When include_expenses_in_product_cost is true (default), cost = item total + allocated_expense (landed cost).
     * When false, cost = item total only (base cost), expenses are recorded but not included in product cost.
     *
     * @param  array<int, array<string, mixed>>  $requestItems  Same order as persisted purchase items (for optional sale_price per line)
     */
    protected function updateProductCostFromPurchase(Purchase $purchase, ?int $userId = null, array $requestItems = []): void
    {
        $items = $purchase->items()->orderBy('id')->get();
        $includeExpenses = $purchase->include_expenses_in_product_cost ?? true;

        // Group by product_id in case same product appears in multiple rows (weighted average)
        $productCosts = [];
        $productSaleWeighted = [];

        foreach ($items as $index => $item) {
            $itemTotal = (float) $item->total;
            if ($includeExpenses) {
                $itemTotal += (float) ($item->allocated_expense ?? 0);
            }
            $costPerUnit = $item->quantity > 0 ? $itemTotal / $item->quantity : 0;

            if (!isset($productCosts[$item->product_id])) {
                $productCosts[$item->product_id] = ['sum' => 0, 'qty' => 0];
            }
            $productCosts[$item->product_id]['sum'] += $costPerUnit * $item->quantity;
            $productCosts[$item->product_id]['qty'] += $item->quantity;

            $req = $requestItems[$index] ?? [];
            if (array_key_exists('sale_price', $req) && $req['sale_price'] !== null && $req['sale_price'] !== '') {
                $lineSale = (float) $req['sale_price'];
                $pid = $item->product_id;
                if (!isset($productSaleWeighted[$pid])) {
                    $productSaleWeighted[$pid] = ['sum' => 0.0, 'qty' => 0];
                }
                $productSaleWeighted[$pid]['sum'] += $lineSale * (int) $item->quantity;
                $productSaleWeighted[$pid]['qty'] += (int) $item->quantity;
            }
        }

        $reason = 'Purchase ' . $purchase->reference_no;

        foreach ($productCosts as $productId => $data) {
            $costPerUnit = $data['qty'] > 0 ? $data['sum'] / $data['qty'] : 0;
            $product = Product::find($productId);
            if (!$product) {
                continue;
            }

            $prices = ['cost_price' => round($costPerUnit, 2)];

            if (isset($productSaleWeighted[$productId]) && $productSaleWeighted[$productId]['qty'] > 0) {
                $avgSale = $productSaleWeighted[$productId]['sum'] / $productSaleWeighted[$productId]['qty'];
                $prices['sale_price'] = round($avgSale, 2);
            }

            $this->productPriceService->updatePrices($product, $prices, $userId, $reason);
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
     * Update supplier payable balance
     *
     * @param int $supplierId
     * @param float $amount
     * @return void
     */
    protected function updateSupplierPayableBalance(int $supplierId, float $amount): void
    {
        $supplier = Supplier::findOrFail($supplierId);
        $supplier->payable_balance = ($supplier->payable_balance ?? 0) + $amount;
        $supplier->save();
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
        if ($paidAmount <= 0) {
            return Purchase::PAYMENT_STATUS_PENDING;
        }

        if ($paidAmount >= $grandTotal) {
            return Purchase::PAYMENT_STATUS_PAID;
        }

        return Purchase::PAYMENT_STATUS_PARTIAL;
    }

    /**
     * Generate unique reference number
     *
     * @return string
     */
    protected function generateReferenceNo(): string
    {
        $prefix = 'PUR-';
        $date = date('Ymd');
        $lastPurchase = Purchase::whereDate('created_at', today())
            ->orderBy('id', 'desc')
            ->first();

        if ($lastPurchase) {
            $lastRef = $lastPurchase->reference_no;
            $lastNumber = (int) substr($lastRef, -4);
            $newNumber = $lastNumber + 1;
        } else {
            $newNumber = 1;
        }

        return $prefix . $date . '-' . str_pad($newNumber, 4, '0', STR_PAD_LEFT);
    }

    /**
     * Update a purchase with new items and expenses.
     *
     * @param Purchase $purchase
     * @param array $data
     * @return Purchase
     * @throws \Exception
     */
    public function updatePurchase(Purchase $purchase, array $data): Purchase
    {
        return DB::transaction(function () use ($purchase, $data) {
            // Reverse stock for current items if received
            if ($purchase->status === Purchase::STATUS_RECEIVED) {
                foreach ($purchase->items as $item) {
                    $this->decreaseStock($item->product_id, $purchase->warehouse_id, $item->quantity);
                }
            }

            // Reverse supplier payable
            if ($purchase->payment_status !== Purchase::PAYMENT_STATUS_PAID) {
                $amountToReverse = $purchase->grand_total - $purchase->paid_amount;
                $supplier = $purchase->supplier;
                $supplier->payable_balance = max(0, $supplier->payable_balance - $amountToReverse);
                $supplier->save();
            }

            // Delete old expenses
            Expense::where('purchase_id', $purchase->id)->delete();

            // Delete old items
            $purchase->items()->delete();

            // Recalculate totals
            $totalAmount = 0;
            foreach ($data['items'] as $item) {
                $totalAmount += ($item['net_unit_cost'] * $item['quantity']);
            }
            $discount = $data['discount'] ?? 0;
            $grandTotal = $totalAmount - $discount;
            $paidAmount = $data['paid_amount'] ?? 0;
            $paymentStatus = $this->calculatePaymentStatus($grandTotal, $paidAmount);

            // Update purchase record
            $purchase->update([
                'warehouse_id' => $data['warehouse_id'],
                'supplier_id' => $data['supplier_id'],
                'date' => $data['date'],
                'reference_no' => $data['reference_no'] ?? $purchase->reference_no,
                'total_amount' => $totalAmount,
                'discount' => $discount,
                'grand_total' => $grandTotal,
                'paid_amount' => $paidAmount,
                'payment_status' => $paymentStatus,
                'status' => $data['status'] ?? $purchase->status,
                'note' => $data['note'] ?? null,
                'include_expenses_in_product_cost' => $data['include_expenses_in_product_cost'] ?? $purchase->include_expenses_in_product_cost ?? true,
            ]);

            // Create new items and update stock
            foreach ($data['items'] as $itemData) {
                $this->createPurchaseItem($purchase, $itemData);
            }

            // Create linked expenses (purchase-level vs product-level by product_id)
            $purchaseLevelTotal = 0.0;
            $productExpenseTotals = [];
            if (!empty($data['expenses'])) {
                foreach ($data['expenses'] as $expenseData) {
                    $amount = (float) ($expenseData['amount'] ?? 0);
                    if ($amount <= 0) continue;

                    $productId = !empty($expenseData['product_id']) ? (int) $expenseData['product_id'] : null;

                    Expense::create([
                        'warehouse_id' => $data['warehouse_id'],
                        'expense_category_id' => $expenseData['expense_category_id'],
                        'purchase_id' => $purchase->id,
                        'product_id' => $productId,
                        'user_id' => $data['user_id'],
                        'amount' => $amount,
                        'date' => $data['date'],
                        'note' => $expenseData['note'] ?? 'Linked to purchase ' . $purchase->reference_no,
                    ]);

                    if ($productId !== null) {
                        $productExpenseTotals[$productId] = ($productExpenseTotals[$productId] ?? 0) + $amount;
                    } else {
                        $purchaseLevelTotal += $amount;
                    }
                }
            }

            if (($purchaseLevelTotal > 0 || !empty($productExpenseTotals)) && $totalAmount > 0) {
                if ($purchaseLevelTotal > 0) {
                    $this->allocateExpensesAcrossAllItems($purchase, $totalAmount, $purchaseLevelTotal);
                } else {
                    $this->resetAllocatedExpenses($purchase);
                }
                if (!empty($productExpenseTotals)) {
                    $this->addProductExpensesToItems($purchase, $productExpenseTotals);
                }
            }

            $this->updateProductCostFromPurchase($purchase, $data['user_id'], $data['items'] ?? []);

            if ($paymentStatus !== Purchase::PAYMENT_STATUS_PAID) {
                $this->updateSupplierPayableBalance($data['supplier_id'], $grandTotal - $paidAmount);
            }

            return $purchase->load(['items.product', 'warehouse', 'supplier', 'user', 'expenses.expenseCategory']);
        });
    }

    /**
     * Delete purchase and reverse stock changes
     *
     * @param Purchase $purchase
     * @return bool
     * @throws \Exception
     */
    public function deletePurchase(Purchase $purchase): bool
    {
        return DB::transaction(function () use ($purchase) {
            // Reverse stock changes if purchase was received
            if ($purchase->status === Purchase::STATUS_RECEIVED) {
                foreach ($purchase->items as $item) {
                    $this->decreaseStock(
                        $item->product_id,
                        $purchase->warehouse_id,
                        $item->quantity
                    );
                }
            }

            // Reverse supplier payable balance if credit purchase
            if ($purchase->payment_status !== Purchase::PAYMENT_STATUS_PAID) {
                $amountToReverse = $purchase->grand_total - $purchase->paid_amount;
                $supplier = $purchase->supplier;
                $supplier->payable_balance = max(0, $supplier->payable_balance - $amountToReverse);
                $supplier->save();
            }

            // Delete purchase (items will be deleted via cascade)
            return $purchase->delete();
        });
    }
}

