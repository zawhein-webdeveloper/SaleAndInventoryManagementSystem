<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    /**
     * Display a listing of users.
     * Requires: users.view permission
     */
    public function index(Request $request): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('users.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view users.',
            ], 403);
        }

        $query = User::query();

        // Search functionality
        if ($request->has('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        // Filter by active status
        if ($request->has('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        // Include relationships
        if ($request->boolean('with_roles')) {
            $query->with('roles');
        }

        if ($request->boolean('with_permissions')) {
            $query->with('permissions');
        }

        if ($request->boolean('with_warehouses')) {
            $query->with(['warehouses', 'defaultWarehouse']);
        }

        // Sorting
        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        // Pagination
        $perPage = $request->get('per_page', 15);
        $users = $query->paginate($perPage);

        // Hide sensitive data
        $users->getCollection()->transform(function ($user) {
            $user->makeHidden(['password', 'two_factor_secret', 'two_factor_recovery_codes']);
            return $user;
        });

        return response()->json([
            'success' => true,
            'data' => $users->items(),
            'meta' => [
                'current_page' => $users->currentPage(),
                'from' => $users->firstItem(),
                'last_page' => $users->lastPage(),
                'per_page' => $users->perPage(),
                'to' => $users->lastItem(),
                'total' => $users->total(),
            ],
        ]);
    }

    /**
     * Store a newly created user.
     * Requires: users.create permission
     */
    public function store(Request $request): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('users.create')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to create users.',
            ], 403);
        }

        try {
            $validated = $request->validate([
                'name' => 'required|string|max:255',
                'email' => 'required|string|email|max:255|unique:users,email',
                'password' => 'required|string|min:6|confirmed',
                'language' => 'nullable|string|max:10',
                'is_active' => 'nullable|boolean',
                'roles' => 'nullable|array',
                'roles.*' => 'exists:roles,id',
                'warehouses' => 'nullable|array',
                'warehouses.*' => 'exists:warehouses,id',
                'default_warehouse_id' => 'nullable|exists:warehouses,id',
            ], [
                'name.required' => 'Name is required',
                'email.required' => 'Email is required',
                'email.email' => 'Email must be valid',
                'email.unique' => 'Email already exists',
                'password.required' => 'Password is required',
                'password.min' => 'Password must be at least 6 characters',
                'password.confirmed' => 'Password confirmation does not match',
            ]);

            // Create user
            $user = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => Hash::make($validated['password']),
                'language' => $validated['language'] ?? 'en',
                'is_active' => $validated['is_active'] ?? true,
                'default_warehouse_id' => $validated['default_warehouse_id'] ?? null,
            ]);

            // Assign roles if provided
            if (isset($validated['roles']) && !empty($validated['roles'])) {
                $user->syncRoles($validated['roles']);
            }

            // Assign warehouses if provided
            if (isset($validated['warehouses']) && !empty($validated['warehouses'])) {
                $warehouseData = [];
                foreach ($validated['warehouses'] as $warehouseId) {
                    $warehouseData[$warehouseId] = [
                        'is_default' => ($warehouseId == $validated['default_warehouse_id']),
                    ];
                }
                $user->warehouses()->sync($warehouseData);
            }

            $user->load(['roles', 'warehouses', 'defaultWarehouse']);
            $user->makeHidden(['password', 'two_factor_secret', 'two_factor_recovery_codes']);

            return response()->json([
                'success' => true,
                'message' => 'User created successfully',
                'data' => $user,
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
                'message' => 'Failed to create user',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Display the specified user.
     * Requires: users.view permission
     */
    public function show(Request $request, User $user): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('users.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view users.',
            ], 403);
        }

        // Load relationships
        $user->load(['roles.permissions', 'permissions', 'warehouses', 'defaultWarehouse']);

        // Hide sensitive data
        $user->makeHidden(['password', 'two_factor_secret', 'two_factor_recovery_codes']);

        return response()->json([
            'success' => true,
            'data' => [
                'user' => $user,
                'roles' => $user->roles,
                'permissions' => $user->getAllPermissions(),
            ],
        ]);
    }

    /**
     * Update the specified user.
     * Requires: users.edit permission
     */
    public function update(Request $request, User $user): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('users.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to edit users.',
            ], 403);
        }

        try {
            $validated = $request->validate([
                'name' => 'sometimes|required|string|max:255',
                'email' => [
                    'sometimes',
                    'required',
                    'string',
                    'email',
                    'max:255',
                    Rule::unique('users')->ignore($user->id),
                ],
                'password' => 'nullable|string|min:6|confirmed',
                'language' => 'nullable|string|max:10',
                'is_active' => 'nullable|boolean',
                'roles' => 'nullable|array',
                'roles.*' => 'exists:roles,id',
                'warehouses' => 'nullable|array',
                'warehouses.*' => 'exists:warehouses,id',
                'default_warehouse_id' => 'nullable|exists:warehouses,id',
            ], [
                'name.required' => 'Name is required',
                'email.required' => 'Email is required',
                'email.email' => 'Email must be valid',
                'email.unique' => 'Email already exists',
                'password.min' => 'Password must be at least 6 characters',
                'password.confirmed' => 'Password confirmation does not match',
            ]);

            // Update user fields
            $updateData = [];
            if (isset($validated['name'])) {
                $updateData['name'] = $validated['name'];
            }
            if (isset($validated['email'])) {
                $updateData['email'] = $validated['email'];
            }
            if (isset($validated['password'])) {
                $updateData['password'] = Hash::make($validated['password']);
            }
            if (isset($validated['language'])) {
                $updateData['language'] = $validated['language'];
            }
            if (isset($validated['is_active'])) {
                $updateData['is_active'] = $validated['is_active'];
            }
            if (isset($validated['default_warehouse_id'])) {
                $updateData['default_warehouse_id'] = $validated['default_warehouse_id'];
            }

            if (!empty($updateData)) {
                $user->update($updateData);
            }

            // Update roles if provided
            if (isset($validated['roles'])) {
                $user->syncRoles($validated['roles']);
            }

            // Update warehouses if provided
            if (isset($validated['warehouses'])) {
                $warehouseData = [];
                foreach ($validated['warehouses'] as $warehouseId) {
                    $warehouseData[$warehouseId] = [
                        'is_default' => ($warehouseId == ($validated['default_warehouse_id'] ?? $user->default_warehouse_id)),
                    ];
                }
                $user->warehouses()->sync($warehouseData);
            }

            $user->load(['roles', 'warehouses', 'defaultWarehouse']);
            $user->makeHidden(['password', 'two_factor_secret', 'two_factor_recovery_codes']);

            return response()->json([
                'success' => true,
                'message' => 'User updated successfully',
                'data' => $user,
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
                'message' => 'Failed to update user',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Remove the specified user.
     * Requires: users.delete permission
     */
    public function destroy(Request $request, User $user): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('users.delete')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to delete users.',
            ], 403);
        }

        try {
            // Prevent self-deletion
            if ($request->user()->id === $user->id) {
                return response()->json([
                    'success' => false,
                    'message' => 'You cannot delete your own account.',
                ], 422);
            }

            $user->delete();

            return response()->json([
                'success' => true,
                'message' => 'User deleted successfully',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete user',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
