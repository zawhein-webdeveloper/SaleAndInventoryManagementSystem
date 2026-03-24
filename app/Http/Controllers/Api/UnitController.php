<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\UnitStoreRequest;
use App\Http\Requests\UnitUpdateRequest;
use App\Models\Unit;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class UnitController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        if (!$request->user()->can('units.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view units.',
            ], 403);
        }

        $query = Unit::query();

        if ($request->has('search') && $request->get('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('short_name', 'like', "%{$search}%");
            });
        }

        if ($request->boolean('with_products_count')) {
            $query->withCount('products');
        }

        $sortBy = $request->get('sort_by', 'name');
        $sortOrder = $request->get('sort_order', 'asc');
        $query->orderBy($sortBy, $sortOrder);

        $perPage = $request->get('per_page', 15);
        $units = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $units,
        ]);
    }

    public function all(Request $request): JsonResponse
    {
        if (!$request->user()->can('units.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view units.',
            ], 403);
        }

        $units = Unit::select('id', 'name', 'short_name')
            ->orderBy('name')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $units,
        ]);
    }

    public function store(UnitStoreRequest $request): JsonResponse
    {
        try {
            $validated = $request->validated();
            $unit = Unit::create($validated);

            return response()->json([
                'success' => true,
                'message' => 'Unit created successfully',
                'data' => $unit,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to create unit',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function show(Request $request, Unit $unit): JsonResponse
    {
        if (!$request->user()->can('units.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view units.',
            ], 403);
        }

        if ($request->boolean('with_products_count')) {
            $unit->loadCount('products');
        }

        return response()->json([
            'success' => true,
            'data' => $unit,
        ]);
    }

    public function update(UnitUpdateRequest $request, Unit $unit): JsonResponse
    {
        try {
            $validated = $request->validated();
            $unit->update($validated);

            return response()->json([
                'success' => true,
                'message' => 'Unit updated successfully',
                'data' => $unit->fresh(),
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to update unit',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function destroy(Request $request, Unit $unit): JsonResponse
    {
        if (!$request->user()->can('units.delete')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to delete units.',
            ], 403);
        }

        try {
            if ($unit->products()->exists()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot delete unit. It has associated products.',
                ], 422);
            }

            $unit->delete();

            return response()->json([
                'success' => true,
                'message' => 'Unit deleted successfully',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete unit',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}

