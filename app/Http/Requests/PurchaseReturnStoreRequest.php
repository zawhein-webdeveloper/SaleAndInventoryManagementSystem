<?php

namespace App\Http\Requests;

use App\Models\Purchase;
use App\Models\ReturnTransaction;
use App\Models\ReturnTransactionItem;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

class PurchaseReturnStoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('purchase-returns.create');
    }

    /**
     * When returning against a purchase, warehouse and supplier must match that purchase — set them server-side.
     */
    protected function prepareForValidation(): void
    {
        $purchaseId = $this->input('purchase_id');
        if ($purchaseId === null || $purchaseId === '') {
            return;
        }

        $purchase = Purchase::query()->find((int) $purchaseId);
        if ($purchase) {
            $this->merge([
                'warehouse_id' => (int) $purchase->warehouse_id,
                'supplier_id' => (int) $purchase->supplier_id,
            ]);
        }
    }

    public function rules(): array
    {
        return [
            'purchase_id' => 'nullable|integer|exists:purchases,id',
            // For purchase-linked returns, warehouse_id is injected in prepareForValidation from the purchase.
            'warehouse_id' => 'required|integer|exists:warehouses,id',
            'supplier_id' => [
                Rule::requiredIf(fn () => ! $this->filled('purchase_id')),
                'nullable',
                'integer',
                'exists:suppliers,id',
            ],
            'reference_no' => 'nullable|string|max:100|unique:return_transactions,reference_no',
            'note' => 'nullable|string|max:1000',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.total' => 'required|numeric|min:0|max:999999999.99',
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            $purchaseId = $this->input('purchase_id');
            if (! $purchaseId) {
                return;
            }

            $purchase = Purchase::with('items')->find((int) $purchaseId);
            if (! $purchase) {
                return;
            }

            $warehouseId = (int) $this->input('warehouse_id');
            if ($warehouseId !== (int) $purchase->warehouse_id) {
                $validator->errors()->add('warehouse_id', 'Warehouse must match the original purchase warehouse.');
            }

            if (! $this->filled('supplier_id')) {
                $validator->errors()->add('supplier_id', 'Supplier is required for this purchase.');
            } elseif ((int) $this->input('supplier_id') !== (int) $purchase->supplier_id) {
                $validator->errors()->add('supplier_id', 'Supplier must match the original purchase.');
            }

            $boughtByProduct = [];
            $valueByProduct = [];
            foreach ($purchase->items as $line) {
                $pid = (int) $line->product_id;
                $boughtByProduct[$pid] = ($boughtByProduct[$pid] ?? 0) + (int) $line->quantity;
                $lineValue = (float) $line->total + (float) ($line->allocated_expense ?? 0);
                $valueByProduct[$pid] = ($valueByProduct[$pid] ?? 0) + $lineValue;
            }

            $returnedBefore = ReturnTransactionItem::query()
                ->whereHas('returnTransaction', function ($q) use ($purchaseId) {
                    $q->where('purchase_id', (int) $purchaseId)
                        ->where('type', ReturnTransaction::TYPE_PURCHASE_RETURN);
                })
                ->selectRaw('product_id, SUM(quantity) as qty')
                ->groupBy('product_id')
                ->pluck('qty', 'product_id')
                ->map(fn ($q) => (int) $q)
                ->all();

            $items = $this->input('items', []);
            $returnQtyByProduct = [];

            foreach ($items as $index => $item) {
                $pid = isset($item['product_id']) ? (int) $item['product_id'] : 0;
                if (! isset($boughtByProduct[$pid])) {
                    $validator->errors()->add(
                        "items.{$index}.product_id",
                        'Product is not on the original purchase.'
                    );

                    continue;
                }

                $qty = (int) ($item['quantity'] ?? 0);
                $returnQtyByProduct[$pid] = ($returnQtyByProduct[$pid] ?? 0) + $qty;

                $already = $returnedBefore[$pid] ?? 0;
                $maxReturn = $boughtByProduct[$pid] - $already;
                if ($returnQtyByProduct[$pid] > $maxReturn) {
                    $validator->errors()->add(
                        "items.{$index}.quantity",
                        "Return quantity cannot exceed what was purchased minus already returned (max {$maxReturn} for this product on this purchase)."
                    );
                }

                $boughtQty = $boughtByProduct[$pid];
                $unitValue = $boughtQty > 0 ? $valueByProduct[$pid] / $boughtQty : 0;
                $expected = round($unitValue * $qty, 2);
                $total = isset($item['total']) ? (float) $item['total'] : 0;
                if (abs($total - $expected) > 0.02) {
                    $validator->errors()->add(
                        "items.{$index}.total",
                        'Line total must match the original purchase unit value for this product (expected '.number_format($expected, 2).').'
                    );
                }
            }
        });
    }

    public function messages(): array
    {
        return [
            'warehouse_id.required' => 'Warehouse is required',
            'warehouse_id.exists' => 'Selected warehouse does not exist',
            'supplier_id.required' => 'Supplier is required when not returning against a purchase',
            'supplier_id.exists' => 'Selected supplier does not exist',
            'reference_no.unique' => 'This reference number already exists',
            'items.required' => 'At least one item is required',
            'items.min' => 'At least one item is required',
            'items.*.product_id.required' => 'Product is required for all items',
            'items.*.product_id.exists' => 'One or more selected products do not exist',
            'items.*.quantity.required' => 'Quantity is required for all items',
            'items.*.quantity.min' => 'Quantity must be at least 1',
            'items.*.total.required' => 'Total is required for all items',
            'items.*.total.min' => 'Total must be at least 0',
        ];
    }

    protected function failedAuthorization(): void
    {
        throw new HttpResponseException(
            response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to create purchase returns.',
            ], 403)
        );
    }

    protected function failedValidation(Validator $validator): void
    {
        throw new HttpResponseException(
            response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422)
        );
    }
}
