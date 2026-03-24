<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Warehouse;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;

class WarehouseController extends Controller
{
    /**
     * Display a listing of warehouses.
     * Requires: warehouses.view permission
     */
    public function index(Request $request): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('warehouses.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view warehouses.',
            ], 403);
        }

        $query = Warehouse::query();

        // Search functionality
        if ($request->has('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('address', 'like', "%{$search}%");
            });
        }

        // Sorting
        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        // Pagination
        $perPage = $request->get('per_page', 15);
        $warehouses = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $warehouses,
        ]);
    }

    /**
     * Store a newly created warehouse.
     * Requires: warehouses.create permission
     */
    public function store(Request $request): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('warehouses.create')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to create warehouses.',
            ], 403);
        }

        try {
            $validated = $request->validate([
                'name' => 'required|string|max:255|unique:warehouses,name',
                'phone' => 'nullable|string|max:20',
                'address' => 'nullable|string|max:500',
            ], [
                'name.required' => 'Warehouse name is required',
                'name.unique' => 'A warehouse with this name already exists',
                'phone.max' => 'Phone number must not exceed 20 characters',
                'address.max' => 'Address must not exceed 500 characters',
            ]);

            $warehouse = Warehouse::create($validated);

            return response()->json([
                'success' => true,
                'message' => 'Warehouse created successfully',
                'data' => $warehouse,
            ], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to create warehouse',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Display the specified warehouse.
     * Requires: warehouses.view permission
     */
    public function show(Request $request, Warehouse $warehouse): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('warehouses.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view warehouses.',
            ], 403);
        }

        // Load relationships if needed
        if ($request->boolean('with_products')) {
            $warehouse->load('products');
        }

        if ($request->boolean('with_stats')) {
            $warehouse->loadCount(['products', 'purchases', 'sales']);
        }

        return response()->json([
            'success' => true,
            'data' => $warehouse,
        ]);
    }

    /**
     * Update the specified warehouse.
     * Requires: warehouses.edit permission
     */
    public function update(Request $request, Warehouse $warehouse): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('warehouses.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to edit warehouses.',
            ], 403);
        }

        try {
            $validated = $request->validate([
                'name' => 'required|string|max:255|unique:warehouses,name,' . $warehouse->id,
                'phone' => 'nullable|string|max:20',
                'address' => 'nullable|string|max:500',
            ], [
                'name.required' => 'Warehouse name is required',
                'name.unique' => 'A warehouse with this name already exists',
                'phone.max' => 'Phone number must not exceed 20 characters',
                'address.max' => 'Address must not exceed 500 characters',
            ]);

            $warehouse->update($validated);

            return response()->json([
                'success' => true,
                'message' => 'Warehouse updated successfully',
                'data' => $warehouse->fresh(),
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to update warehouse',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Remove the specified warehouse.
     * Requires: warehouses.delete permission
     */
    public function destroy(Request $request, Warehouse $warehouse): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('warehouses.delete')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to delete warehouses.',
            ], 403);
        }

        try {
            // Check if warehouse has related records
            $hasProducts = $warehouse->products()->exists();
            $hasPurchases = $warehouse->purchases()->exists();
            $hasSales = $warehouse->sales()->exists();
            $hasExpenses = $warehouse->expenses()->exists();
            $hasReturnTransactions = $warehouse->returnTransactions()->exists();

            if ($hasProducts || $hasPurchases || $hasSales || $hasExpenses || $hasReturnTransactions) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot delete warehouse. It has associated products, purchases, sales, expenses, or return transactions.',
                    'data' => [
                        'has_products' => $hasProducts,
                        'has_purchases' => $hasPurchases,
                        'has_sales' => $hasSales,
                        'has_expenses' => $hasExpenses,
                        'has_return_transactions' => $hasReturnTransactions,
                    ],
                ], 422);
            }

            $warehouse->delete();

            return response()->json([
                'success' => true,
                'message' => 'Warehouse deleted successfully',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete warehouse',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get all warehouses (for dropdowns/selects).
     * - Admin role: sees all warehouses
     * - Other users: only see warehouses assigned in user_warehouses table
     * - If only 1 warehouse assigned, frontend will auto-select and hide dropdown
     */
    public function all(Request $request): JsonResponse
    {
        $user = $request->user();
        $isAdmin = $user->hasRole('admin');
        $assignedCount = $user->warehouses()->count();
        if ($isAdmin) {
            $warehouses = Warehouse::select('id', 'name')
                ->orderBy('name')
                ->get();
        } else {
            $warehouses = $user->warehouses()
                ->select('warehouses.id', 'warehouses.name')
                ->orderBy('warehouses.name')
                ->get();
        }

        return response()->json([
            'success' => true,
            'data' => $warehouses,
            'meta' => [
                'default_warehouse_id' => $user->default_warehouse_id,
                'has_single_warehouse' => $warehouses->count() === 1,
                'is_admin' => $isAdmin,
                'assigned_count' => $assignedCount,
            ],
        ]);
    }
}
