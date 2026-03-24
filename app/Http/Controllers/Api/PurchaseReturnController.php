<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\PurchaseReturnStoreRequest;
use App\Models\ReturnTransaction;
use App\Services\ReturnTransactionService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class PurchaseReturnController extends Controller
{
    protected $returnTransactionService;

    public function __construct(ReturnTransactionService $returnTransactionService)
    {
        $this->returnTransactionService = $returnTransactionService;
    }

    /**
     * Display a listing of purchase returns.
     */
    public function index(Request $request): JsonResponse
    {
        if (!$request->user()->can('purchase-returns.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view purchase returns.',
            ], 403);
        }

        $query = ReturnTransaction::where('type', ReturnTransaction::TYPE_PURCHASE_RETURN)
            ->with([
                'warehouse',
                'supplier',
                'user',
                'purchase' => fn ($q) => $q->select('id', 'reference_no'),
            ]);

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
                    })
                    ->orWhereHas('purchase', function ($q) use ($search) {
                        $q->where('reference_no', 'like', "%{$search}%");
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

        // Date range filter
        if ($request->has('date_from')) {
            $query->whereDate('created_at', '>=', $request->get('date_from'));
        }

        if ($request->has('date_to')) {
            $query->whereDate('created_at', '<=', $request->get('date_to'));
        }

        // Sort
        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        // Paginate
        $perPage = $request->get('per_page', 15);
        $returns = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $returns->items(),
            'meta' => [
                'current_page' => $returns->currentPage(),
                'from' => $returns->firstItem(),
                'last_page' => $returns->lastPage(),
                'per_page' => $returns->perPage(),
                'to' => $returns->lastItem(),
                'total' => $returns->total(),
            ],
        ]);
    }

    /**
     * Store a newly created purchase return.
     */
    public function store(PurchaseReturnStoreRequest $request): JsonResponse
    {
        try {
            $data = $request->validated();
            $data['user_id'] = $request->user()->id;

            $returnTransaction = $this->returnTransactionService->createPurchaseReturn($data);

            return response()->json([
                'success' => true,
                'message' => 'Purchase return created successfully',
                'data' => $returnTransaction->load([
                    'items.product',
                    'warehouse',
                    'supplier',
                    'user',
                    'purchase' => fn ($q) => $q->select('id', 'reference_no'),
                ]),
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to create purchase return',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Display the specified purchase return.
     */
    public function show(Request $request, ReturnTransaction $returnTransaction): JsonResponse
    {
        if (!$request->user()->can('purchase-returns.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view purchase returns.',
            ], 403);
        }

        // Ensure it's a purchase return
        if ($returnTransaction->type !== ReturnTransaction::TYPE_PURCHASE_RETURN) {
            return response()->json([
                'success' => false,
                'message' => 'This is not a purchase return transaction.',
            ], 404);
        }

        $returnTransaction->load([
            'items.product.unit',
            'items.product.category',
            'warehouse',
            'supplier',
            'user',
            'purchase' => fn ($q) => $q->select('id', 'reference_no'),
        ]);

        return response()->json([
            'success' => true,
            'data' => $returnTransaction,
        ]);
    }

    /**
     * Remove the specified purchase return.
     */
    public function destroy(Request $request, ReturnTransaction $returnTransaction): JsonResponse
    {
        if (!$request->user()->can('purchase-returns.delete')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to delete purchase returns.',
            ], 403);
        }
        if ($returnTransaction->type !== ReturnTransaction::TYPE_PURCHASE_RETURN) {
            return response()->json([
                'success' => false,
                'message' => 'This is not a purchase return transaction.',
            ], 404);
        }

        try {
            $this->returnTransactionService->deleteReturnTransaction($returnTransaction);
            return response()->json([
                'success' => true,
                'message' => 'Purchase return deleted successfully',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete purchase return',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
