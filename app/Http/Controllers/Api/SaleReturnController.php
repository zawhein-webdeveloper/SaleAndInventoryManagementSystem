<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\SaleReturnStoreRequest;
use App\Models\ReturnTransaction;
use App\Services\ReturnTransactionService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class SaleReturnController extends Controller
{
    protected $returnTransactionService;

    public function __construct(ReturnTransactionService $returnTransactionService)
    {
        $this->returnTransactionService = $returnTransactionService;
    }

    /**
     * Display a listing of sale returns.
     */
    public function index(Request $request): JsonResponse
    {
        if (!$request->user()->can('sale-return.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view sale returns.',
            ], 403);
        }

        $query = ReturnTransaction::where('type', ReturnTransaction::TYPE_SALE_RETURN)
            ->with([
                'warehouse',
                'customer',
                'user',
                'sale' => fn ($q) => $q->select('id', 'reference_no'),
            ]);

        // Search
        if ($request->has('search') && $request->get('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('reference_no', 'like', "%{$search}%")
                    ->orWhereHas('customer', function ($q) use ($search) {
                        $q->where('name', 'like', "%{$search}%");
                    })
                    ->orWhereHas('warehouse', function ($q) use ($search) {
                        $q->where('name', 'like', "%{$search}%");
                    })
                    ->orWhereHas('sale', function ($q) use ($search) {
                        $q->where('reference_no', 'like', "%{$search}%");
                    });
            });
        }

        // Filter by warehouse
        if ($request->has('warehouse_id')) {
            $query->where('warehouse_id', $request->get('warehouse_id'));
        }

        // Filter by customer
        if ($request->has('customer_id')) {
            $query->where('customer_id', $request->get('customer_id'));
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
     * Store a newly created sale return.
     */
    public function store(SaleReturnStoreRequest $request): JsonResponse
    {
        try {
            $data = $request->validated();
            $data['user_id'] = $request->user()->id;

            $returnTransaction = $this->returnTransactionService->createSaleReturn($data);
            return response()->json([
                'success' => true,
                'message' => 'Sale return created successfully',
                'data' => $returnTransaction->load([
                    'items.product',
                    'warehouse',
                    'customer',
                    'user',
                    'sale' => fn ($q) => $q->select('id', 'reference_no'),
                ]),
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to create sale return',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Display the specified sale return.
     */
    public function show(Request $request, ReturnTransaction $returnTransaction): JsonResponse
    {
        if (!$request->user()->can('sale-return.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view sale returns.',
            ], 403);
        }

        // Ensure it's a sale return
        if ($returnTransaction->type !== ReturnTransaction::TYPE_SALE_RETURN) {
            return response()->json([
                'success' => false,
                'message' => 'This is not a sale return transaction.',
            ], 404);
        }

        $returnTransaction->load([
            'items.product.unit',
            'items.product.category',
            'warehouse',
            'customer',
            'user',
            'sale' => fn ($q) => $q->select('id', 'reference_no'),
        ]);

        return response()->json([
            'success' => true,
            'data' => $returnTransaction,
        ]);
    }

    /**
     * Remove the specified sale return.
     */
    public function destroy(Request $request, ReturnTransaction $returnTransaction): JsonResponse
    {
        if (!$request->user()->can('sale-return.delete')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to delete sale returns.',
            ], 403);
        }

        // Ensure it's a sale return
        if ($returnTransaction->type !== ReturnTransaction::TYPE_SALE_RETURN) {
            return response()->json([
                'success' => false,
                'message' => 'This is not a sale return transaction.',
            ], 404);
        }

        try {
            $this->returnTransactionService->deleteReturnTransaction($returnTransaction);

            return response()->json([
                'success' => true,
                'message' => 'Sale return deleted successfully',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete sale return',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
