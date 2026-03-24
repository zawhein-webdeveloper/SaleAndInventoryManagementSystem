<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\PurchaseStoreRequest;
use App\Http\Requests\PurchaseUpdateRequest;
use App\Models\Purchase;
use App\Models\ReturnTransaction;
use App\Models\ReturnTransactionItem;
use App\Services\PurchaseService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class PurchaseController extends Controller
{
    protected $purchaseService;

    public function __construct(PurchaseService $purchaseService)
    {
        $this->purchaseService = $purchaseService;
    }

    /**
     * Display a listing of purchases.
     */
    public function index(Request $request): JsonResponse
    {
        if (!$request->user()->can('purchases.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view purchases.',
            ], 403);
        }

        $query = Purchase::with(['warehouse', 'supplier', 'user']);

        // Search
        if ($request->has('search') && $request->get('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('reference_no', 'like', "%{$search}%")
                    ->orWhereHas('supplier', function ($q) use ($search) {
                        $q->where('name', 'like', "%{$search}%");
                    })
                    ->orWhereHas('warehouse', function ($q) use ($search) {
                        $q->where('name', 'like', "%{$search}%");
                    });
            });
        }

        // Filter by warehouse
        if ($request->has('warehouse_id')) {
            $query->where('warehouse_id', $request->get('warehouse_id'));
        }

        // Filter by supplier
        if ($request->has('supplier_id')) {
            $query->where('supplier_id', $request->get('supplier_id'));
        }

        // Filter by payment status
        if ($request->has('payment_status')) {
            $query->where('payment_status', $request->get('payment_status'));
        }

        // Filter by status
        if ($request->has('status')) {
            $query->where('status', $request->get('status'));
        }

        // Date range filter
        if ($request->has('date_from')) {
            $query->whereDate('date', '>=', $request->get('date_from'));
        }

        if ($request->has('date_to')) {
            $query->whereDate('date', '<=', $request->get('date_to'));
        }

        // Sort
        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        // Paginate
        $perPage = $request->get('per_page', 15);
        $purchases = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $purchases->items(),
            'meta' => [
                'current_page' => $purchases->currentPage(),
                'from' => $purchases->firstItem(),
                'last_page' => $purchases->lastPage(),
                'per_page' => $purchases->perPage(),
                'to' => $purchases->lastItem(),
                'total' => $purchases->total(),
            ],
        ]);
    }

    /**
     * Store a newly created purchase.
     */
    public function store(PurchaseStoreRequest $request): JsonResponse
    {
        try {
            $data = $request->validated();
            $data['user_id'] = $request->user()->id;

            $purchase = $this->purchaseService->createPurchase($data);

            return response()->json([
                'success' => true,
                'message' => 'Purchase created successfully',
                'data' => $purchase->load(['items.product', 'warehouse', 'supplier', 'user', 'expenses.expenseCategory']),
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to create purchase',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Update the specified purchase.
     */
    public function update(PurchaseUpdateRequest $request, Purchase $purchase): JsonResponse
    {
        try {
            $data = $request->validated();
            $data['user_id'] = $request->user()->id;
            $purchase = $this->purchaseService->updatePurchase($purchase, $data);
            return response()->json([
                'success' => true,
                'message' => 'Purchase updated successfully',
                'data' => $purchase,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to update purchase',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Display the specified purchase.
     */
    public function show(Request $request, Purchase $purchase): JsonResponse
    {
        if (!$request->user()->can('purchases.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view purchases.',
            ], 403);
        }

        $purchase->load(['items.product.unit', 'items.product.category', 'warehouse', 'supplier', 'user', 'expenses.expenseCategory']);

        $returnedQuantities = ReturnTransactionItem::query()
            ->whereHas('returnTransaction', function ($q) use ($purchase) {
                $q->where('purchase_id', $purchase->id)
                    ->where('type', ReturnTransaction::TYPE_PURCHASE_RETURN);
            })
            ->selectRaw('product_id, SUM(quantity) as qty')
            ->groupBy('product_id')
            ->pluck('qty', 'product_id')
            ->map(fn ($q) => (int) $q)
            ->all();

        return response()->json([
            'success' => true,
            'data' => $purchase,
            'returned_quantities' => $returnedQuantities,
        ]);
    }

    /**
     * Remove the specified purchase.
     */
    public function destroy(Request $request, Purchase $purchase): JsonResponse
    {
        if (!$request->user()->can('purchases.delete')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to delete purchases.',
            ], 403);
        }

        try {
            $this->purchaseService->deletePurchase($purchase);

            return response()->json([
                'success' => true,
                'message' => 'Purchase deleted successfully',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete purchase',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
