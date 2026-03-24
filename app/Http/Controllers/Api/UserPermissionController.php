<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Spatie\Permission\Models\Permission;

class UserPermissionController extends Controller
{
    /**
     * Get all permissions for a user.
     * Requires: users.view permission
     */
    public function index(Request $request, User $user): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('users.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view user permissions.',
            ], 403);
        }

        $permissions = $user->getAllPermissions();

        return response()->json([
            'success' => true,
            'data' => $permissions,
        ]);
    }

    /**
     * Assign permissions to a user.
     * Requires: users.edit permission
     */
    public function store(Request $request, User $user): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('users.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to assign permissions.',
            ], 403);
        }

        $validated = $request->validate([
            'permissions' => 'required|array',
            'permissions.*' => 'exists:permissions,id',
        ]);

        $permissions = Permission::whereIn('id', $validated['permissions'])->get();
        $user->syncPermissions($permissions);

        $user->load('permissions');
        $user->makeHidden(['password', 'two_factor_secret', 'two_factor_recovery_codes']);

        return response()->json([
            'success' => true,
            'message' => 'Permissions assigned successfully',
            'data' => [
                'user' => $user,
                'permissions' => $user->getAllPermissions(),
            ],
        ], 201);
    }

    /**
     * Assign a single permission to a user.
     * Requires: users.edit permission
     */
    public function assignPermission(Request $request, User $user): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('users.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to assign permissions.',
            ], 403);
        }

        $validated = $request->validate([
            'permission_id' => 'required|exists:permissions,id',
        ]);

        $permission = Permission::findOrFail($validated['permission_id']);

        if ($user->hasPermissionTo($permission)) {
            return response()->json([
                'success' => false,
                'message' => 'User already has this permission',
            ], 400);
        }

        $user->givePermissionTo($permission);
        $user->load('permissions');
        $user->makeHidden(['password', 'two_factor_secret', 'two_factor_recovery_codes']);

        return response()->json([
            'success' => true,
            'message' => 'Permission assigned successfully',
            'data' => [
                'user' => $user,
                'permission' => $permission,
            ],
        ], 201);
    }

    /**
     * Remove a permission from a user.
     * Requires: users.edit permission
     */
    public function removePermission(Request $request, User $user): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('users.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to remove permissions.',
            ], 403);
        }

        $validated = $request->validate([
            'permission_id' => 'required|exists:permissions,id',
        ]);

        $permission = Permission::findOrFail($validated['permission_id']);

        if (!$user->hasPermissionTo($permission)) {
            return response()->json([
                'success' => false,
                'message' => 'User does not have this permission',
            ], 400);
        }

        $user->revokePermissionTo($permission);
        $user->load('permissions');
        $user->makeHidden(['password', 'two_factor_secret', 'two_factor_recovery_codes']);

        return response()->json([
            'success' => true,
            'message' => 'Permission removed successfully',
            'data' => [
                'user' => $user,
                'permissions' => $user->getAllPermissions(),
            ],
        ]);
    }
}

