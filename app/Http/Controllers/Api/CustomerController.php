<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class CustomerController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        if (!$request->user()->can('customers.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view customers.',
            ], 403);
        }

        $query = Customer::query();

        if ($request->has('search') && $request->get('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('address', 'like', "%{$search}%");
            });
        }

        if ($request->boolean('with_sales_count')) {
            $query->withCount('sales');
        }

        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        $perPage = $request->get('per_page', 15);
        $customers = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $customers,
        ]);
    }

    public function all(Request $request): JsonResponse
    {
        if (!$request->user()->can('customers.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view customers.',
            ], 403);
        }
        $query = Customer::select('id', 'name', 'phone');
        if ($request->has('search') && $request->get('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            });
        }
        $query->orderBy('name');
        if ($request->has('page') && $request->has('per_page')) {
            $perPage = $request->get('per_page', 20);
            $customers = $query->paginate($perPage);

            return response()->json([
                'success' => true,
                'data' => $customers->items(),
                'meta' => [
                    'current_page' => $customers->currentPage(),
                    'per_page' => $customers->perPage(),
                    'total' => $customers->total(),
                    'last_page' => $customers->lastPage(),
                    'has_more' => $customers->hasMorePages(),
                ],
            ]);
        }
        $customers = $query->get();

        return response()->json([
            'success' => true,
            'data' => $customers,
        ]);
    }

    public function show(Request $request, Customer $customer): JsonResponse
    {
        if (!$request->user()->can('customers.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view customers.',
            ], 403);
        }

        if ($request->boolean('with_sales')) {
            $customer->load('sales');
        }

        if ($request->boolean('with_sales_count')) {
            $customer->loadCount('sales');
        }

        return response()->json([
            'success' => true,
            'data' => $customer,
        ]);
    }

    /**
     * Store a newly created customer.
     */
    public function store(Request $request): JsonResponse
    {
        if (!$request->user()->can('customers.create')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to create customers.',
            ], 403);
        }

        try {
            $validated = $request->validate([
                'name' => 'required|string|max:255',
                'phone' => 'nullable|string|max:255',
                'address' => 'nullable|string',
                'balance' => 'nullable|numeric|min:0',
            ], [
                'name.required' => 'Customer name is required',
                'name.max' => 'Customer name must not exceed 255 characters',
                'phone.max' => 'Phone number must not exceed 255 characters',
                'balance.numeric' => 'Balance must be a number',
                'balance.min' => 'Balance cannot be negative',
            ]);

            $customer = Customer::create([
                'name' => $validated['name'],
                'phone' => $validated['phone'] ?? '',
                'address' => $validated['address'] ?? null,
                'balance' => $validated['balance'] ?? 0,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Customer created successfully',
                'data' => $customer,
            ], 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to create customer',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
