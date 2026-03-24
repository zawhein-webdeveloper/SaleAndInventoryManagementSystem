<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;

class RolePermissionController extends Controller
{
    /**
     * Get all permissions for a role.
     */
    public function index(Role $role): JsonResponse
    {
        $permissions = $role->permissions;

        return response()->json([
            'success' => true,
            'data' => $permissions,
        ]);
    }

    /**
     * Assign permissions to a role.
     */
    public function store(Request $request, Role $role): JsonResponse
    {
        $validated = $request->validate([
            'permissions' => 'required|array',
            'permissions.*' => 'exists:permissions,id',
        ]);

        $permissions = Permission::whereIn('id', $validated['permissions'])->get();
        $role->syncPermissions($permissions);

        $role->load('permissions');

        return response()->json([
            'success' => true,
            'message' => 'Permissions assigned successfully',
            'data' => [
                'role' => $role,
                'permissions' => $role->permissions,
            ],
        ], 201);
    }

    /**
     * Assign a single permission to a role.
     */
    public function assignPermission(Request $request, Role $role): JsonResponse
    {
        $validated = $request->validate([
            'permission_id' => 'required|exists:permissions,id',
        ]);

        $permission = Permission::findOrFail($validated['permission_id']);

        if ($role->hasPermissionTo($permission)) {
            return response()->json([
                'success' => false,
                'message' => 'Role already has this permission',
            ], 400);
        }

        $role->givePermissionTo($permission);
        $role->load('permissions');

        return response()->json([
            'success' => true,
            'message' => 'Permission assigned successfully',
            'data' => [
                'role' => $role,
                'permission' => $permission,
            ],
        ], 201);
    }

    /**
     * Remove a permission from a role.
     */
    public function removePermission(Request $request, Role $role): JsonResponse
    {
        $validated = $request->validate([
            'permission_id' => 'required|exists:permissions,id',
        ]);

        $permission = Permission::findOrFail($validated['permission_id']);

        if (!$role->hasPermissionTo($permission)) {
            return response()->json([
                'success' => false,
                'message' => 'Role does not have this permission',
            ], 400);
        }

        $role->revokePermissionTo($permission);
        $role->load('permissions');

        return response()->json([
            'success' => true,
            'message' => 'Permission removed successfully',
            'data' => [
                'role' => $role,
                'permissions' => $role->permissions,
            ],
        ]);
    }

    /**
     * Get role with all permissions.
     */
    public function show(Role $role): JsonResponse
    {
        $role->load('permissions');

        return response()->json([
            'success' => true,
            'data' => $role,
        ]);
    }
}

