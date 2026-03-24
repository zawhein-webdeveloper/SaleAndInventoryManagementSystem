<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Warehouse;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class UserWarehouseController extends Controller
{
    /**
     * Get warehouses assigned to a user.
     * Requires: users.view permission
     */
    public function index(Request $request, User $user): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('users.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view user warehouses.',
            ], 403);
        }

        $warehouses = $user->warehouses()->get();

        return response()->json([
            'success' => true,
            'data' => $warehouses,
        ]);
    }

    /**
     * Assign warehouses to a user.
     * Requires: users.edit permission
     */
    public function store(Request $request, User $user): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('users.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to assign warehouses.',
            ], 403);
        }

        $validated = $request->validate([
            'warehouse_ids' => 'required|array',
            'warehouse_ids.*' => 'exists:warehouses,id',
            'default_warehouse_id' => 'nullable|exists:warehouses,id',
        ]);

        $warehouseData = [];
        foreach ($validated['warehouse_ids'] as $warehouseId) {
            $warehouseData[$warehouseId] = [
                'is_default' => ($warehouseId == ($validated['default_warehouse_id'] ?? null)),
            ];
        }

        $user->warehouses()->sync($warehouseData);

        // Update default warehouse if provided
        if (isset($validated['default_warehouse_id'])) {
            $user->update(['default_warehouse_id' => $validated['default_warehouse_id']]);
        }

        $user->load('warehouses');

        return response()->json([
            'success' => true,
            'message' => 'Warehouses assigned successfully',
            'data' => $user->warehouses,
        ]);
    }

    /**
     * Remove warehouse assignment from a user.
     * Requires: users.edit permission
     */
    public function destroy(Request $request, User $user, Warehouse $warehouse): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('users.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to remove warehouse assignments.',
            ], 403);
        }

        $user->warehouses()->detach($warehouse->id);

        // If this was the default warehouse, clear it
        if ($user->default_warehouse_id == $warehouse->id) {
            $user->update(['default_warehouse_id' => null]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Warehouse assignment removed successfully',
        ]);
    }
}
