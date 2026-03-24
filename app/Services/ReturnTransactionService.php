<?php

namespace App\Services;

use App\Models\ReturnTransaction;
use App\Models\ReturnTransactionItem;
use App\Models\ProductWarehouse;
use App\Models\Purchase;
use App\Models\Sale;
use App\Models\Supplier;
use App\Models\Customer;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ReturnTransactionService
{
    /**
     * Create a purchase return transaction
     *
     * @param array $data
     * @return ReturnTransaction
     * @throws \Exception
     */
    public function createPurchaseReturn(array $data): ReturnTransaction
    {
        return DB::transaction(function () use ($data) {
            // Stock must be removed from the same warehouse goods were received into — do not rely on the client alone.
            if (! empty($data['purchase_id'])) {
                $sourcePurchase = Purchase::query()->findOrFail((int) $data['purchase_id']);
                $data['warehouse_id'] = (int) $sourcePurchase->warehouse_id;
                $data['supplier_id'] = (int) $sourcePurchase->supplier_id;
            }

            // Calculate grand total
            $grandTotal = 0;
            foreach ($data['items'] as $item) {
                $grandTotal += $item['total'];
            }

            // Create return transaction
            $returnTransaction = ReturnTransaction::create([
                'warehouse_id' => $data['warehouse_id'],
                'supplier_id' => $data['supplier_id'],
                'user_id' => $data['user_id'],
                'type' => ReturnTransaction::TYPE_PURCHASE_RETURN,
                'purchase_id' => $data['purchase_id'] ?? null,
                'reference_no' => $data['reference_no'] ?? $this->generateReferenceNo(ReturnTransaction::TYPE_PURCHASE_RETURN),
                'grand_total' => $grandTotal,
                'note' => $data['note'] ?? null,
            ]);

            // Create return items and decrease stock
            foreach ($data['items'] as $itemData) {
                $this->createReturnItem($returnTransaction, $itemData);
            }

            // Update supplier payable balance (decrease because we're returning)
            $this->updateSupplierPayableBalance(
                $data['supplier_id'],
                -$grandTotal // Negative to decrease
            );

            // Reload return transaction with relationships
            return $returnTransaction->load(['items.product', 'warehouse', 'supplier', 'user', 'purchase']);
        });
    }

    /**
     * Create a sale return transaction
     *
     * @param array $data
     * @return ReturnTransaction
     * @throws \Exception
     */
    public function createSaleReturn(array $data): ReturnTransaction
    {
        return DB::transaction(function () use ($data) {
            // Stock must go back to the same warehouse the sale shipped from — do not rely on the client alone.
            if (! empty($data['sale_id'])) {
                $sourceSale = Sale::query()->findOrFail((int) $data['sale_id']);
                $data['warehouse_id'] = (int) $sourceSale->warehouse_id;
            }

            // Calculate grand total
            $grandTotal = 0;
            foreach ($data['items'] as $item) {
                $grandTotal += $item['total'];
            }

            // Create return transaction
            $returnTransaction = ReturnTransaction::create([
                'warehouse_id' => $data['warehouse_id'],
                'customer_id' => $data['customer_id'] ?? null,
                'user_id' => $data['user_id'],
                'type' => ReturnTransaction::TYPE_SALE_RETURN,
                'sale_id' => $data['sale_id'] ?? null,
                'reference_no' => $data['reference_no'] ?? $this->generateReferenceNo(ReturnTransaction::TYPE_SALE_RETURN),
                'grand_total' => $grandTotal,
                'note' => $data['note'] ?? null,
            ]);

            // Create return items and increase stock
            foreach ($data['items'] as $itemData) {
                $this->createReturnItem($returnTransaction, $itemData, true);
            }

            // Update customer credit balance (decrease because we're returning)
            if (! empty($data['customer_id'])) {
                $this->updateCustomerCreditBalance(
                    (int) $data['customer_id'],
                    -$grandTotal // Negative to decrease
                );
            }

            // Reload return transaction with relationships
            return $returnTransaction->load(['items.product', 'warehouse', 'customer', 'user', 'sale']);
        });
    }

    /**
     * Create a return transaction item and update stock
     *
     * @param ReturnTransaction $returnTransaction
     * @param array $itemData
     * @param bool $increaseStock For sale returns, we increase stock
     * @return ReturnTransactionItem
     */
    protected function createReturnItem(ReturnTransaction $returnTransaction, array $itemData, bool $increaseStock = false): ReturnTransactionItem
    {
        $returnItem = ReturnTransactionItem::create([
            'return_transaction_id' => $returnTransaction->id,
            'product_id' => $itemData['product_id'],
            'quantity' => $itemData['quantity'],
            'total' => $itemData['total'],
        ]);

        // Update stock in warehouse
        if ($returnTransaction->isPurchaseReturn()) {
            // Purchase return: decrease stock
            $this->decreaseStock(
                $itemData['product_id'],
                $returnTransaction->warehouse_id,
                $itemData['quantity']
            );
        } elseif ($returnTransaction->isSaleReturn()) {
            // Sale return: increase stock
            $this->increaseStock(
                $itemData['product_id'],
                $returnTransaction->warehouse_id,
                $itemData['quantity']
            );
        }

        return $returnItem;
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
     * @param float $amount (negative to decrease)
     * @return void
     */
    protected function updateSupplierPayableBalance(int $supplierId, float $amount): void
    {
        $supplier = Supplier::findOrFail($supplierId);
        $supplier->payable_balance = max(0, ($supplier->payable_balance ?? 0) + $amount);
        $supplier->save();
    }

    /**
     * Update customer credit balance
     *
     * @param int $customerId
     * @param float $amount (negative to decrease)
     * @return void
     */
    protected function updateCustomerCreditBalance(int $customerId, float $amount): void
    {
        $customer = Customer::findOrFail($customerId);
        $customer->balance = max(0, ($customer->balance ?? 0) + $amount);
        $customer->save();
    }

    /**
     * Generate unique reference number
     *
     * @param int $type
     * @return string
     */
    protected function generateReferenceNo(int $type): string
    {
        $prefix = $type === ReturnTransaction::TYPE_PURCHASE_RETURN ? 'PRET-' : 'SRET-';
        $date = date('Ymd');
        $lastReturn = ReturnTransaction::where('type', $type)
            ->whereDate('created_at', today())
            ->orderBy('id', 'desc')
            ->first();

        if ($lastReturn) {
            $lastRef = $lastReturn->reference_no;
            $lastNumber = (int) substr($lastRef, -4);
            $newNumber = $lastNumber + 1;
        } else {
            $newNumber = 1;
        }

        return $prefix . $date . '-' . str_pad($newNumber, 4, '0', STR_PAD_LEFT);
    }

    /**
     * Delete return transaction and reverse changes
     *
     * @param ReturnTransaction $returnTransaction
     * @return bool
     * @throws \Exception
     */
    public function deleteReturnTransaction(ReturnTransaction $returnTransaction): bool
    {
        return DB::transaction(function () use ($returnTransaction) {
            // Reverse stock changes
            foreach ($returnTransaction->items as $item) {
                if ($returnTransaction->isPurchaseReturn()) {
                    // Reverse: increase stock back
                    $this->increaseStock(
                        $item->product_id,
                        $returnTransaction->warehouse_id,
                        $item->quantity
                    );
                } elseif ($returnTransaction->isSaleReturn()) {
                    // Reverse: decrease stock back
                    $this->decreaseStock(
                        $item->product_id,
                        $returnTransaction->warehouse_id,
                        $item->quantity
                    );
                }
            }

            // Reverse supplier/customer balance changes
            if ($returnTransaction->isPurchaseReturn() && $returnTransaction->supplier_id) {
                $this->updateSupplierPayableBalance(
                    $returnTransaction->supplier_id,
                    $returnTransaction->grand_total // Positive to increase back
                );
            } elseif ($returnTransaction->isSaleReturn() && $returnTransaction->customer_id) {
                $this->updateCustomerCreditBalance(
                    $returnTransaction->customer_id,
                    $returnTransaction->grand_total // Positive to increase back
                );
            }

            // Delete return transaction (items will be deleted via cascade)
            return $returnTransaction->delete();
        });
    }
}

