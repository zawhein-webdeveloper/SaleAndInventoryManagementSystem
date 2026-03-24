<?php

namespace App\Http\Controllers\Api;

use Exception;
use App\Models\ReturnTransaction;
use App\Models\ReturnTransactionItem;
use App\Models\Sale;
use App\Models\Product;
use Illuminate\Http\Request;
use App\Services\SaleService;
use App\Models\ProductWarehouse;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use App\Http\Requests\SaleStoreRequest;
use App\Http\Requests\SaleRepayRequest;

class SaleController extends Controller
{
    protected $saleService;

    public function __construct(SaleService $saleService)
    {
        $this->saleService = $saleService;
    }

    /**
     * Display a listing of sales.
     */
    public function index(Request $request): JsonResponse
    {
        if (!$request->user()->can('sales.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view sales.',
            ], 403);
        }

        $query = Sale::with(['warehouse', 'customer', 'user']);

        // Search
        if ($request->has('search') && $request->get('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('reference_no', 'like', "%{$search}%")
                    ->orWhere('voucher_code', 'like', "%{$search}%")
                    ->orWhereHas('customer', function ($q) use ($search) {
                        $q->where('name', 'like', "%{$search}%");
                    })
                    ->orWhereHas('user', function ($q) use ($search) {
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

        // Filter by customer
        if ($request->has('customer_id')) {
            $query->where('customer_id', $request->get('customer_id'));
        }

        // Filter by staff (user)
        if ($request->has('user_id')) {
            $query->where('user_id', $request->get('user_id'));
        }

        // Filter by payment status
        if ($request->has('payment_status')) {
            $query->where('payment_status', $request->get('payment_status'));
        }

        // Filter by payment method
        if ($request->has('payment_method')) {
            $query->where('payment_method', $request->get('payment_method'));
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
        $sales = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $sales->items(),
            'meta' => [
                'current_page'  => $sales->currentPage(),
                'from'          => $sales->firstItem(),
                'last_page'     => $sales->lastPage(),
                'per_page'      => $sales->perPage(),
                'to'            => $sales->lastItem(),
                'total'         => $sales->total(),
            ]
        ]);
    }

    /**
     * Get available stock for a product in a warehouse
     */
    public function getStock(Request $request): JsonResponse
    {
        if (!$request->user()->can('sales.create')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view stock.',
            ], 403);
        }

        $productId = $request->get('product_id');
        $warehouseId = $request->get('warehouse_id');

        if (!$productId || !$warehouseId) {
            return response()->json([
                'success' => false,
                'message' => 'Product ID and Warehouse ID are required',
            ], 422);
        }

        $availableStock = $this->saleService->getAvailableStock($productId, $warehouseId);

        $product = Product::find($productId);

        $discountAmount = 0;
        $discountPercent = 0;

        if ($product) {
            $activeCampaign = $product->getActiveDiscountCampaign();
            if ($activeCampaign) {
                $discountAmount = (float) $activeCampaign->discount_amount;
                $discountPercent = (float) $activeCampaign->discount_percent;
            } else {
                $productWarehouse = ProductWarehouse::where([
                    'product_id' => $productId,
                    'warehouse_id' => $warehouseId,
                ])->first();

                if ($productWarehouse) {
                    $discountAmount = (float) $productWarehouse->discount_amount;
                    $discountPercent = (float) $productWarehouse->discount_percent;
                }
            }
        }

        return response()->json([
            'success' => true,
            'data' => [
                'product_id' => $productId,
                'warehouse_id' => $warehouseId,
                'available_stock' => $availableStock,
                'discount_amount' => $discountAmount,
                'discount_percent' => $discountPercent,
            ],
        ]);
    }

    /**
     * Get available stock for multiple products in a warehouse (batch)
     */
    public function getBatchStock(Request $request): JsonResponse
    {
        if (!$request->user()->can('sales.create')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view stock.',
            ], 403);
        }

        $productIds = $request->get('product_ids');
        $warehouseId = $request->get('warehouse_id');

        if (!$productIds || !$warehouseId) {
            return response()->json([
                'success' => false,
                'message' => 'Product IDs and Warehouse ID are required',
            ], 422);
        }

        if (is_string($productIds)) {
            $productIds = explode(',', $productIds);
        }

        if (!is_array($productIds)) {
            $productIds = [$productIds];
        }

        $productIds = array_filter(array_map('intval', $productIds));

        if (empty($productIds)) {
            return response()->json([
                'success' => false,
                'message' => 'At least one valid Product ID is required',
            ], 422);
        }

        $stocks = ProductWarehouse::where('warehouse_id', $warehouseId)
            ->whereIn('product_id', $productIds)
            ->get()
            ->keyBy('product_id');

        $products = Product::whereIn('id', $productIds)->get()->keyBy('id');

        // Build response with all requested product IDs
        $result = [];
        foreach ($productIds as $productId) {
            $productWarehouse = $stocks->get($productId);
            $product = $products->get($productId);

            $discountAmount = 0;
            $discountPercent = 0;

            if ($product) {
                $activeCampaign = $product->getActiveDiscountCampaign();
                if ($activeCampaign) {
                    $discountAmount = (float) $activeCampaign->discount_amount;
                    $discountPercent = (float) $activeCampaign->discount_percent;
                } else if ($productWarehouse) {
                    $discountAmount = (float) $productWarehouse->discount_amount;
                    $discountPercent = (float) $productWarehouse->discount_percent;
                }
            }

            $result[] = [
                'product_id' => $productId,
                'warehouse_id' => (int) $warehouseId,
                'available_stock' => $productWarehouse ? (float) $productWarehouse->quantity : 0,
                'discount_amount' => $discountAmount,
                'discount_percent' => $discountPercent,
            ];
        }

        return response()->json([
            'success' => true,
            'data' => $result,
        ]);
    }

    /**
     * Get product by barcode
     */
    public function getProductByBarcode(Request $request): JsonResponse
    {
        if (!$request->user()->can('sales.create')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view products.',
            ], 403);
        }

        $barcode = $request->get('barcode');
        $warehouseId = $request->get('warehouse_id');

        if (!$barcode) {
            return response()->json([
                'success' => false,
                'message' => 'Barcode is required',
            ], 422);
        }

        $product = Product::where('barcode', $barcode)->first();

        if (!$product) {
            return response()->json([
                'success' => false,
                'message' => 'Product not found',
            ], 404);
        }

        $availableStock = 0;
        $discountAmount = 0;
        $discountPercent = 0;
        if ($warehouseId) {
            $availableStock = $this->saleService->getAvailableStock($product->id, $warehouseId);
            $activeCampaign = $product->getActiveDiscountCampaign();
            if ($activeCampaign) {
                $discountAmount = (float) $activeCampaign->discount_amount;
                $discountPercent = (float) $activeCampaign->discount_percent;
            } else {
                $productWarehouse = ProductWarehouse::where([
                    'product_id' => $product->id,
                    'warehouse_id' => $warehouseId,
                ])->first();
                if ($productWarehouse) {
                    $discountAmount = (float) $productWarehouse->discount_amount;
                    $discountPercent = (float) $productWarehouse->discount_percent;
                }
            }
        }

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $product->id,
                'name' => $product->name,
                'code' => $product->code,
                'barcode' => $product->barcode,
                'sale_price' => (float) $product->sale_price,
                'available_stock' => $availableStock,
                'discount_amount' => $discountAmount,
                'discount_percent' => $discountPercent,
            ],
        ]);
    }

    /**
     * Store a newly created sale.
     */
    public function store(SaleStoreRequest $request): JsonResponse
    {
        try {
            $data = $request->validated();
            $data['user_id'] = $request->user()->id;

            $sale = $this->saleService->createSale($data);

            return response()->json([
                'success' => true,
                'message' => 'Sale created successfully',
                'data' => $sale->load(['items.product', 'warehouse', 'customer', 'user']),
            ], 201);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Repay due amount for a sale (updates paid_amount/payment_status).
     */
    public function repay(SaleRepayRequest $request, Sale $sale): JsonResponse
    {
        if (!$request->user()->can('sales.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to repay sales.',
            ], 403);
        }

        try {
            $data = $request->validated();

            $updated = $this->saleService->repaySale(
                $sale,
                (float) $data['amount'],
                (int) $data['payment_method']
            );

            return response()->json([
                'success' => true,
                'message' => 'Repayment successful',
                'data' => $updated,
            ], 200);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
                'error' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Display the specified sale.
     */
    public function show(Request $request, Sale $sale): JsonResponse
    {
        if (!$request->user()->can('sales.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view sales.',
            ], 403);
        }

        $sale->load(['items.product.unit', 'items.product.category', 'warehouse', 'customer', 'user', 'payments']);

        $returnedQuantities = ReturnTransactionItem::query()
            ->whereHas('returnTransaction', function ($q) use ($sale) {
                $q->where('sale_id', $sale->id)
                    ->where('type', ReturnTransaction::TYPE_SALE_RETURN);
            })
            ->selectRaw('product_id, SUM(quantity) as qty')
            ->groupBy('product_id')
            ->pluck('qty', 'product_id')
            ->map(fn ($q) => (int) $q)
            ->all();

        return response()->json([
            'success' => true,
            'data' => $sale,
            'returned_quantities' => $returnedQuantities,
        ]);
    }

    /**
     * Remove the specified sale.
     */
    public function destroy(Request $request, Sale $sale): JsonResponse
    {
        if (!$request->user()->can('sales.delete')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to delete sales.',
            ], 403);
        }

        try {
            $this->saleService->deleteSale($sale);

            return response()->json([
                'success' => true,
                'message' => 'Sale deleted successfully',
            ]);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete sale',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
