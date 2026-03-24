<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class PurchaseStoreRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()->can('purchases.create');
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'warehouse_id' => 'required|exists:warehouses,id',
            'supplier_id' => 'required|exists:suppliers,id',
            'date' => 'required|date',
            'reference_no' => 'nullable|string|max:100|unique:purchases,reference_no',
            'discount' => 'nullable|numeric|min:0|max:999999999.99',
            'paid_amount' => 'nullable|numeric|min:0|max:999999999.99',
            'status' => 'nullable|integer|in:1,2',
            'note' => 'nullable|string|max:1000',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.net_unit_cost' => 'required|numeric|min:0|max:999999999.99',
            'items.*.sale_price' => 'nullable|numeric|min:0|max:999999999.99',
            'expense_allocation_method' => 'nullable|in:all,product',
            'expenses' => 'nullable|array',
            'expenses.*.expense_category_id' => 'required|exists:expense_categories,id',
            'expenses.*.amount' => 'required|numeric|min:0|max:999999999.99',
            'expenses.*.product_id' => 'nullable|exists:products,id',
            'expenses.*.note' => 'nullable|string|max:500',
            'include_expenses_in_product_cost' => 'nullable|boolean',
        ];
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
            'supplier_id.required' => 'Supplier is required',
            'supplier_id.exists' => 'Selected supplier does not exist',
            'date.required' => 'Purchase date is required',
            'date.date' => 'Invalid date format',
            'reference_no.unique' => 'This reference number already exists',
            'items.required' => 'At least one item is required',
            'items.min' => 'At least one item is required',
            'items.*.product_id.required' => 'Product is required for all items',
            'items.*.product_id.exists' => 'One or more selected products do not exist',
            'items.*.quantity.required' => 'Quantity is required for all items',
            'items.*.quantity.min' => 'Quantity must be at least 1',
            'items.*.net_unit_cost.required' => 'Unit cost is required for all items',
            'items.*.net_unit_cost.min' => 'Unit cost must be greater than 0',
            'expense_allocation_method.in' => 'Expense allocation method must be all or product',
            'expenses.*.expense_category_id.required' => 'Expense category is required',
            'expenses.*.expense_category_id.exists' => 'Selected expense category does not exist',
            'expenses.*.amount.required' => 'Amount is required for all expenses',
            'expenses.*.amount.min' => 'Expense amount must be 0 or greater',
            'expenses.*.product_id.exists' => 'Selected product for expense does not exist',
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
                'message' => 'Unauthorized. You do not have permission to create purchases.',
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
