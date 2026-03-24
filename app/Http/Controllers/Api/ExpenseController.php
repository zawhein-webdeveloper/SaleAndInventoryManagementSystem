<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ExpenseStoreRequest;
use App\Models\Expense;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class ExpenseController extends Controller
{
    /**
     * Display a listing of expenses.
     */
    public function index(Request $request): JsonResponse
    {
        if (!$request->user()->can('expenses.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view expenses.',
            ], 403);
        }

        $query = Expense::with(['warehouse', 'expenseCategory', 'user']);

        // Search
        if ($request->has('search') && $request->get('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('note', 'like', "%{$search}%")
                    ->orWhereHas('warehouse', function ($q) use ($search) {
                        $q->where('name', 'like', "%{$search}%");
                    })
                    ->orWhereHas('expenseCategory', function ($q) use ($search) {
                        $q->where('name', 'like', "%{$search}%");
                    });
            });
        }

        // Filter by warehouse
        if ($request->has('warehouse_id')) {
            $query->where('warehouse_id', $request->get('warehouse_id'));
        }

        // Filter by expense category
        if ($request->has('expense_category_id')) {
            $query->where('expense_category_id', $request->get('expense_category_id'));
        }

        // Date range filter
        if ($request->has('date_from')) {
            $query->whereDate('date', '>=', $request->get('date_from'));
        }

        if ($request->has('date_to')) {
            $query->whereDate('date', '<=', $request->get('date_to'));
        }

        // Sort
        $sortBy = $request->get('sort_by', 'date');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        // Paginate
        $perPage = $request->get('per_page', 15);
        $expenses = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $expenses->items(),
            'meta' => [
                'current_page'  => $expenses->currentPage(),
                'from'          => $expenses->firstItem(),
                'last_page'     => $expenses->lastPage(),
                'per_page'      => $expenses->perPage(),
                'to'            => $expenses->lastItem(),
                'total'         => $expenses->total(),
            ]
        ]);
    }

    /**
     * Store a newly created expense.
     */
    public function store(ExpenseStoreRequest $request): JsonResponse
    {
        try {
            $data = $request->validated();
            $data['user_id'] = $request->user()->id;

            $expense = Expense::create($data);

            return response()->json([
                'success' => true,
                'message' => 'Expense created successfully',
                'data' => $expense->load(['warehouse', 'expenseCategory', 'user']),
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to create expense',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Display the specified expense.
     */
    public function show(Request $request, Expense $expense): JsonResponse
    {
        if (!$request->user()->can('expenses.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view expenses.',
            ], 403);
        }

        $expense->load(['warehouse', 'expenseCategory', 'user']);

        return response()->json([
            'success' => true,
            'data' => $expense,
        ]);
    }

    /**
     * Update the specified expense.
     */
    public function update(ExpenseStoreRequest $request, Expense $expense): JsonResponse
    {
        if (!$request->user()->can('expenses.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to edit expenses.',
            ], 403);
        }

        try {
            $expense->update($request->validated());

            return response()->json([
                'success' => true,
                'message' => 'Expense updated successfully',
                'data' => $expense->load(['warehouse', 'expenseCategory', 'user']),
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to update expense',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Remove the specified expense.
     */
    public function destroy(Request $request, Expense $expense): JsonResponse
    {
        if (!$request->user()->can('expenses.delete')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to delete expenses.',
            ], 403);
        }

        try {
            $expense->delete();

            return response()->json([
                'success' => true,
                'message' => 'Expense deleted successfully',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete expense',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
