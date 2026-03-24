<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\SupplierStoreRequest;
use App\Http\Requests\SupplierUpdateRequest;
use App\Models\Supplier;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class SupplierController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        if (!$request->user()->can('suppliers.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view suppliers.',
            ], 403);
        }

        $query = Supplier::query();

        if ($request->has('search') && $request->get('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('company_name', 'like', "%{$search}%")
                    ->orWhere('address', 'like', "%{$search}%");
            });
        }

        if ($request->boolean('with_purchases_count')) {
            $query->withCount('purchases');
        }

        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        $perPage = $request->get('per_page', 15);
        $suppliers = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $suppliers->items(),
            'meta' => [
                'current_page' => $suppliers->currentPage(),
                'from' => $suppliers->firstItem(),
                'last_page' => $suppliers->lastPage(),
                'per_page' => $suppliers->perPage(),
                'to' => $suppliers->lastItem(),
                'total' => $suppliers->total(),
            ],
        ]);
    }

    public function all(Request $request): JsonResponse
    {
        if (!$request->user()->can('suppliers.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view suppliers.',
            ], 403);
        }

        $suppliers = Supplier::select('id', 'name', 'company_name', 'phone')
            ->orderBy('name')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $suppliers,
        ]);
    }

    public function store(SupplierStoreRequest $request): JsonResponse
    {
        try {
            $validated = $request->validated();
            // Set default payable_balance if not provided
            if (!isset($validated['payable_balance'])) {
                $validated['payable_balance'] = 0.00;
            }
            $supplier = Supplier::create($validated);

            return response()->json([
                'success' => true,
                'message' => 'Supplier created successfully',
                'data' => $supplier,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to create supplier',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function show(Request $request, Supplier $supplier): JsonResponse
    {
        if (!$request->user()->can('suppliers.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view suppliers.',
            ], 403);
        }

        if ($request->boolean('with_purchases')) {
            $supplier->load('purchases');
        }

        if ($request->boolean('with_purchases_count')) {
            $supplier->loadCount('purchases');
        }

        return response()->json([
            'success' => true,
            'data' => $supplier,
        ]);
    }

    public function update(SupplierUpdateRequest $request, Supplier $supplier): JsonResponse
    {
        try {
            $validated = $request->validated();
            $supplier->update($validated);

            return response()->json([
                'success' => true,
                'message' => 'Supplier updated successfully',
                'data' => $supplier->fresh(),
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to update supplier',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function destroy(Request $request, Supplier $supplier): JsonResponse
    {
        if (!$request->user()->can('suppliers.delete')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to delete suppliers.',
            ], 403);
        }

        try {
            if ($supplier->purchases()->exists()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot delete supplier. It has associated purchases.',
                ], 422);
            }

            $supplier->delete();

            return response()->json([
                'success' => true,
                'message' => 'Supplier deleted successfully',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete supplier',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
