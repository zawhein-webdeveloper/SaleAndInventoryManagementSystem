<?php

namespace App\Http\Controllers\Api;

use App\Models\Product;
use Illuminate\Http\Request;
use App\Exports\ProductsExport;
use App\Imports\ProductsImport;
use App\Models\ProductWarehouse;
use App\Models\ProductPriceHistory;
use Illuminate\Http\JsonResponse;
use App\Services\FileUploadService;
use App\Services\ProductPriceService;
use App\Http\Controllers\Controller;
use Maatwebsite\Excel\Facades\Excel;
use App\Exports\ProductPriceUpdateExport;
use App\Imports\ProductPriceUpdateImport;
use App\Http\Requests\ProductStoreRequest;
use App\Http\Requests\ProductUpdateRequest;

class ProductController extends Controller
{
    protected ProductPriceService $productPriceService;

    public function __construct(ProductPriceService $productPriceService)
    {
        $this->productPriceService = $productPriceService;
    }

    public function index(Request $request): JsonResponse
    {
        if (!$request->user()->can('products.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view products.',
            ], 403);
        }

        $query = Product::with(['category', 'brand', 'unit']);

        if ($request->has('search') && $request->get('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('code', 'like', "%{$search}%")
                    ->orWhere('barcode', 'like', "%{$search}%")
                    ->orWhereHas('category', function ($q) use ($search) {
                        $q->where('name', 'like', "%{$search}%");
                    })
                    ->orWhereHas('brand', function ($q) use ($search) {
                        $q->where('name', 'like', "%{$search}%");
                    });
            });
        }

        // Filter by category
        if ($request->has('category_id')) {
            $query->where('category_id', $request->get('category_id'));
        }

        // Filter by brand
        if ($request->has('brand_id')) {
            $query->where('brand_id', $request->get('brand_id'));
        }

        // Filter by low stock
        if ($request->boolean('low_stock')) {
            $query->whereColumn('alert_quantity', '>=', function ($q) {
                $q->selectRaw('COALESCE(SUM(quantity), 0)')
                    ->from('product_warehouse')
                    ->whereColumn('product_warehouse.product_id', 'products.id');
            });
        }

        if ($request->boolean('with_warehouses')) {
            $query->with('warehouses');
        }

        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        $perPage = $request->get('per_page', 15);
        $products = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $products->items(),
            'meta' => [
                'current_page'  => $products->currentPage(),
                'from'          => $products->firstItem(),
                'last_page'     => $products->lastPage(),
                'per_page'      => $products->perPage(),
                'to'            => $products->lastItem(),
                'total'         => $products->total(),
            ]
        ]);
    }

    public function all(Request $request): JsonResponse
    {
        if (!$request->user()->can('products.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view products.',
            ], 403);
        }

        $query = Product::select('id', 'name', 'code', 'barcode', 'category_id', 'brand_id', 'unit_id', 'cost_price', 'sale_price', 'alert_quantity', 'image')
            ->with(['category:id,name', 'brand:id,name', 'unit:id,name,short_name']);
        if ($request->has('search') && $request->get('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('code', 'like', "%{$search}%")
                    ->orWhere('barcode', 'like', "%{$search}%");
            });
        }
        $query->orderBy('name');
        if ($request->has('page') && $request->has('per_page')) {
            $perPage = $request->get('per_page', 20);
            $products = $query->paginate($perPage);
            return response()->json([
                'success' => true,
                'data' => $products->items(),
                'meta' => [
                    'current_page' => $products->currentPage(),
                    'per_page' => $products->perPage(),
                    'total' => $products->total(),
                    'last_page' => $products->lastPage(),
                    'has_more' => $products->hasMorePages(),
                ],
            ]);
        }
        $products = $query->get();

        return response()->json([
            'success' => true,
            'data' => $products,
        ]);
    }

    public function store(ProductStoreRequest $request): JsonResponse
    {
        try {
            $validated = $request->validated();

            // Generate barcode if not provided
            if (empty($validated['barcode']) && !empty($validated['code'])) {
                $validated['barcode'] = $validated['code'];
            }

            // Handle image upload
            if (!empty($validated['image']) && str_starts_with($validated['image'], 'data:image')) {
                $imagePath = FileUploadService::uploadBase64Image(
                    $validated['image'],
                    'products',
                    $validated['name'],
                    [
                        'width' => 400,
                        'height' => 400,
                        'is_resize' => true,
                        'is_watermark' => false,
                    ]
                );
                $validated['image'] = $imagePath;
            }

            $product = Product::create($validated);

            $this->productPriceService->setInitialPrices($product, $request->user()->id);

            // Load relationships
            $product->load(['category', 'brand', 'unit']);

            return response()->json([
                'success' => true,
                'message' => 'Product created successfully',
                'data' => $product,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to create product',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function show(Request $request, Product $product): JsonResponse
    {
        if (!$request->user()->can('products.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view products.',
            ], 403);
        }

        $product->load(['category', 'brand', 'unit']);

        if ($request->boolean('with_warehouses')) {
            $product->load('warehouses');
        }

        return response()->json([
            'success' => true,
            'data' => $product,
        ]);
    }

    public function update(ProductUpdateRequest $request, Product $product): JsonResponse
    {
        try {
            $validated = $request->validated();

            $oldImagePath = $product->getRawOriginal('image');

            // Handle image upload
            if (!empty($validated['image']) && str_starts_with($validated['image'], 'data:image')) {
                if ($oldImagePath) {
                    FileUploadService::deleteFile($oldImagePath);
                }
                $imagePath = FileUploadService::uploadBase64Image(
                    $validated['image'],
                    'products',
                    $validated['name'],
                    [
                        'width' => 400,
                        'height' => 400,
                        'is_resize' => true,
                        'is_watermark' => false,
                    ]
                );
                $validated['image'] = $imagePath;
            } elseif (empty($validated['image']) && $oldImagePath) {
                FileUploadService::deleteFile($oldImagePath);
                $validated['image'] = null;
            } elseif (!empty($validated['image']) && !str_starts_with($validated['image'], 'data:image')) {
                // Existing URL, don't update
                unset($validated['image']);
            }

            // Generate barcode if not provided and code changed
            if (empty($validated['barcode']) && isset($validated['code']) && $validated['code'] !== $product->code) {
                $validated['barcode'] = $validated['code'];
            }

            // Extract price fields and reason for ProductPriceService
            $priceChangeReason = $validated['price_change_reason'] ?? null;
            unset($validated['price_change_reason']);

            $priceFields = [];
            if (isset($validated['cost_price'])) {
                $priceFields['cost_price'] = $validated['cost_price'];
                unset($validated['cost_price']);
            }
            if (isset($validated['sale_price'])) {
                $priceFields['sale_price'] = $validated['sale_price'];
                unset($validated['sale_price']);
            }

            // Update non-price fields
            $product->update($validated);

            // Update prices via ProductPriceService (handles history)
            if (!empty($priceFields)) {
                $this->productPriceService->updatePrices($product, $priceFields, $request->user()->id, $priceChangeReason);
            }

            // Load relationships
            $product->load(['category', 'brand', 'unit']);

            return response()->json([
                'success' => true,
                'message' => 'Product updated successfully',
                'data' => $product->fresh(),
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to update product',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function destroy(Request $request, Product $product): JsonResponse
    {
        if (!$request->user()->can('products.delete')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to delete products.',
            ], 403);
        }

        try {
            // Check if product has associated records
            if ($product->purchaseItems()->exists() || $product->saleItems()->exists()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot delete product. It has associated purchase or sale records.',
                ], 422);
            }

            $imagePath = $product->getRawOriginal('image');
            if ($imagePath) {
                FileUploadService::deleteFile($imagePath);
            }

            $product->delete();

            return response()->json([
                'success' => true,
                'message' => 'Product deleted successfully',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete product',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function export(Request $request)
    {
        if (!$request->user()->can('products.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to export products.',
            ], 403);
        }

        try {
            $filename = 'products_' . date('Y-m-d_His') . '.xlsx';
            return Excel::download(new ProductsExport, $filename);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to export products',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function import(Request $request): JsonResponse
    {
        if (!$request->user()->can('products.create')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to import products.',
            ], 403);
        }

        try {
            $request->validate([
                'file' => 'required|mimes:xlsx,xls,csv|max:10240', // 10MB max
            ]);

            $file = $request->file('file');

            $import = new ProductsImport();
            Excel::import($import, $file);

            return response()->json([
                'success' => true,
                'message' => 'Products imported successfully',
                'data' => [
                    'imported' => $import->getImportedCount(),
                    'failed' => $import->getFailedCount(),
                    'errors' => $import->getErrors(),
                    'created_categories' => $import->getCreatedCategories(),
                    'created_brands' => $import->getCreatedBrands(),
                    'created_units' => $import->getCreatedUnits(),
                ],
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to import products',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get price history for a product
     */
    public function priceHistory(Request $request, Product $product): JsonResponse
    {
        if (!$request->user()->can('products.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view products.',
            ], 403);
        }

        $perPage = $request->get('per_page', 15);
        $history = ProductPriceHistory::where('product_id', $product->id)
            ->with('changedBy:id,name')
            ->orderBy('created_at', 'desc')
            ->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $history->items(),
            'meta' => [
                'current_page' => $history->currentPage(),
                'from' => $history->firstItem(),
                'last_page' => $history->lastPage(),
                'per_page' => $history->perPage(),
                'to' => $history->lastItem(),
                'total' => $history->total(),
            ],
        ]);
    }

    /**
     * Export products for price update template
     */
    public function exportPriceUpdate(Request $request)
    {
        if (!$request->user()->can('products.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to update products.',
            ], 403);
        }

        try {
            $filters = $request->only(['category_id', 'brand_id', 'warehouse_id', 'search']);
            $filename = 'product_price_update_template_' . date('Y-m-d_His') . '.xlsx';
            return Excel::download(new ProductPriceUpdateExport($filters), $filename);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to export price update template',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Import price updates from Excel
     */
    public function importPriceUpdate(Request $request): JsonResponse
    {
        if (!$request->user()->can('products.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to update products.',
            ], 403);
        }

        try {
            $request->validate([
                'file' => 'required|mimes:xlsx,xls,csv|max:10240', // 10MB max
            ]);

            $file = $request->file('file');

            $import = new ProductPriceUpdateImport();
            Excel::import($import, $file);

            return response()->json([
                'success' => true,
                'message' => 'Price updates imported successfully',
                'data' => [
                    'updated' => $import->getUpdatedCount(),
                    'failed' => $import->getFailedCount(),
                    'errors' => $import->getErrors(),
                ],
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to import price updates',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Update discount for a product in a warehouse
     */
    public function updateWarehouseDiscount(Request $request, Product $product): JsonResponse
    {
        if (!$request->user()->can('products.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to update product discounts.',
            ], 403);
        }

        $request->validate([
            'warehouse_id' => 'required|exists:warehouses,id',
            'discount_amount' => 'nullable|numeric|min:0',
            'discount_percent' => 'nullable|numeric|min:0|max:100',
        ]);

        try {
            $warehouseId = $request->get('warehouse_id');
            $discountAmount = $request->get('discount_amount', 0);
            $discountPercent = $request->get('discount_percent', 0);

            // Ensure only one discount type is set
            if ($discountAmount > 0 && $discountPercent > 0) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot set both discount amount and discount percent. Please choose one.',
                ], 422);
            }

            $productWarehouse = ProductWarehouse::firstOrNew([
                'product_id' => $product->id,
                'warehouse_id' => $warehouseId,
            ]);

            $productWarehouse->discount_amount = $discountAmount;
            $productWarehouse->discount_percent = $discountPercent;
            $productWarehouse->save();

            return response()->json([
                'success' => true,
                'message' => 'Product warehouse discount updated successfully',
                'data' => $productWarehouse,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to update product warehouse discount',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
