<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ExpenseCategoryStoreRequest;
use App\Models\ExpenseCategory;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class ExpenseCategoryController extends Controller
{
    /**
     * Display a listing of expense categories.
     */
    public function index(Request $request): JsonResponse
    {
        if (!$request->user()->can('expense-categories.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view expense categories.',
            ], 403);
        }

        $query = ExpenseCategory::query();

        // Search
        if ($request->has('search') && $request->get('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('code', 'like', "%{$search}%");
            });
        }

        if ($request->boolean('with_expenses_count')) {
            $query->withCount('expenses');
        }

        // Sort
        $sortBy = $request->get('sort_by', 'name');
        $sortOrder = $request->get('sort_order', 'asc');
        $query->orderBy($sortBy, $sortOrder);

        // Paginate
        $perPage = $request->get('per_page', 15);
        $categories = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $categories->items(),
            'meta' => [
                'current_page'  => $categories->currentPage(),
                'from'          => $categories->firstItem(),
                'last_page'     => $categories->lastPage(),
                'per_page'      => $categories->perPage(),
                'to'            => $categories->lastItem(),
                'total'         => $categories->total(),
            ]
        ]);
    }

    /**
     * Get all expense categories (for dropdowns).
     */
    public function all(Request $request): JsonResponse
    {
        if (!$request->user()->can('expense-categories.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view expense categories.',
            ], 403);
        }

        $categories = ExpenseCategory::select('id', 'name', 'code')
            ->orderBy('name')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $categories,
        ]);
    }

    /**
     * Store a newly created expense category.
     */
    public function store(ExpenseCategoryStoreRequest $request): JsonResponse
    {
        try {
            $category = ExpenseCategory::create($request->validated());

            return response()->json([
                'success' => true,
                'message' => 'Expense category created successfully',
                'data' => $category,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to create expense category',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Display the specified expense category.
     */
    public function show(Request $request, ExpenseCategory $expenseCategory): JsonResponse
    {
        if (!$request->user()->can('expense-categories.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view expense categories.',
            ], 403);
        }

        if ($request->boolean('with_expenses_count')) {
            $expenseCategory->loadCount('expenses');
        }

        return response()->json([
            'success' => true,
            'data' => $expenseCategory,
        ]);
    }

    /**
     * Update the specified expense category.
     */
    public function update(ExpenseCategoryStoreRequest $request, ExpenseCategory $expenseCategory): JsonResponse
    {
        if (!$request->user()->can('expense-categories.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to edit expense categories.',
            ], 403);
        }

        try {
            $expenseCategory->update($request->validated());

            return response()->json([
                'success' => true,
                'message' => 'Expense category updated successfully',
                'data' => $expenseCategory,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to update expense category',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Remove the specified expense category.
     */
    public function destroy(Request $request, ExpenseCategory $expenseCategory): JsonResponse
    {
        if (!$request->user()->can('expense-categories.delete')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to delete expense categories.',
            ], 403);
        }

        // Check if category has expenses
        if ($expenseCategory->expenses()->count() > 0) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot delete expense category. It has associated expenses.',
            ], 422);
        }

        try {
            $expenseCategory->delete();

            return response()->json([
                'success' => true,
                'message' => 'Expense category deleted successfully',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete expense category',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
