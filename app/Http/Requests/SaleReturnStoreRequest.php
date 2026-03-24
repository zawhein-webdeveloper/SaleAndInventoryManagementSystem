<?php

namespace App\Http\Requests;

use App\Models\ReturnTransaction;
use App\Models\ReturnTransactionItem;
use App\Models\Sale;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

class SaleReturnStoreRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()->can('sale-return.create');
    }

    /**
     * When returning against a sale, stock must be restored to that sale's warehouse — set it server-side.
     */
    protected function prepareForValidation(): void
    {
        $saleId = $this->input('sale_id');
        if ($saleId === null || $saleId === '') {
            return;
        }

        $sale = Sale::query()->find((int) $saleId);
        if ($sale) {
            $this->merge([
                'warehouse_id' => (int) $sale->warehouse_id,
            ]);
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'sale_id' => 'nullable|integer|exists:sales,id',
            // For sale-linked returns, warehouse_id is injected in prepareForValidation from the sale.
            'warehouse_id' => 'required|integer|exists:warehouses,id',
            'customer_id' => [
                Rule::requiredIf(fn () => ! $this->filled('sale_id')),
                'nullable',
                'exists:customers,id',
            ],
            'reference_no' => 'nullable|string|max:100|unique:return_transactions,reference_no',
            'note' => 'nullable|string|max:1000',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.total' => 'required|numeric|min:0|max:999999999.99',
        ];
    }

    /**
     * Configure the validator instance.
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            $saleId = $this->input('sale_id');
            if (! $saleId) {
                return;
            }

            $sale = Sale::with('items')->find((int) $saleId);
            if (! $sale) {
                return;
            }

            $warehouseId = (int) $this->input('warehouse_id');
            if ($warehouseId !== (int) $sale->warehouse_id) {
                $validator->errors()->add('warehouse_id', 'Warehouse must match the original sale warehouse.');
            }

            $reqCustomer = $this->input('customer_id');
            $saleCustomerId = $sale->customer_id !== null ? (int) $sale->customer_id : null;
            if ($saleCustomerId !== null) {
                if (! $this->filled('customer_id')) {
                    $validator->errors()->add('customer_id', 'Customer is required for this sale.');
                } elseif ((int) $reqCustomer !== $saleCustomerId) {
                    $validator->errors()->add('customer_id', 'Customer must match the original sale.');
                }
            } else {
                if ($reqCustomer !== null && $reqCustomer !== '' && (int) $reqCustomer !== 0) {
                    $validator->errors()->add('customer_id', 'This sale was walk-in; customer must be empty.');
                }
            }

            $soldByProduct = [];
            $valueByProduct = [];
            foreach ($sale->items as $line) {
                $pid = (int) $line->product_id;
                $soldByProduct[$pid] = ($soldByProduct[$pid] ?? 0) + (int) $line->quantity;
                $valueByProduct[$pid] = ($valueByProduct[$pid] ?? 0) + (float) $line->sub_total;
            }

            $returnedBefore = ReturnTransactionItem::query()
                ->whereHas('returnTransaction', function ($q) use ($saleId) {
                    $q->where('sale_id', (int) $saleId)
                        ->where('type', ReturnTransaction::TYPE_SALE_RETURN);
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
                if (! isset($soldByProduct[$pid])) {
                    $validator->errors()->add(
                        "items.{$index}.product_id",
                        'Product is not on the original sale.'
                    );

                    continue;
                }

                $qty = (int) ($item['quantity'] ?? 0);
                $returnQtyByProduct[$pid] = ($returnQtyByProduct[$pid] ?? 0) + $qty;

                $already = $returnedBefore[$pid] ?? 0;
                $maxReturn = $soldByProduct[$pid] - $already;
                if ($returnQtyByProduct[$pid] > $maxReturn) {
                    $validator->errors()->add(
                        "items.{$index}.quantity",
                        "Return quantity cannot exceed what was sold minus already returned (max {$maxReturn} for this product on this sale)."
                    );
                }

                $soldQty = $soldByProduct[$pid];
                $unitValue = $soldQty > 0 ? $valueByProduct[$pid] / $soldQty : 0;
                $expected = round($unitValue * $qty, 2);
                $total = isset($item['total']) ? (float) $item['total'] : 0;
                if (abs($total - $expected) > 0.02) {
                    $validator->errors()->add(
                        "items.{$index}.total",
                        'Line total must match the original sale unit value for this product (expected '.number_format($expected, 2).').'
                    );
                }
            }
        });
    }

    /**
     * Get custom messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'warehouse_id.required' => 'Warehouse is required',
            'warehouse_id.exists' => 'Selected warehouse does not exist',
            'customer_id.required' => 'Customer is required when not returning against a sale',
            'customer_id.exists' => 'Selected customer does not exist',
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

    /**
     * Handle a failed authorization attempt.
     */
    protected function failedAuthorization(): void
    {
        throw new HttpResponseException(
            response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to create sale returns.',
            ], 403)
        );
    }

    /**
     * Handle a failed validation attempt.
     */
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
