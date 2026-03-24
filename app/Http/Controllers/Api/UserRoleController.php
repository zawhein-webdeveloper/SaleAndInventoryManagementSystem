<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Spatie\Permission\Models\Role;

class UserRoleController extends Controller
{
    /**
     * Get all roles for a user.
     * Requires: users.edit or users.view permission
     */
    public function index(Request $request, User $user): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('users.edit') && !$request->user()->can('users.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view user roles.',
            ], 403);
        }

        $roles = $user->roles;

        return response()->json([
            'success' => true,
            'data' => $roles,
        ]);
    }

    /**
     * Assign roles to a user.
     * Requires: users.edit permission
     */
    public function store(Request $request, User $user): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('users.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to assign roles.',
            ], 403);
        }

        $validated = $request->validate([
            'roles' => 'required|array',
            'roles.*' => 'exists:roles,id',
        ]);

        $roles = Role::whereIn('id', $validated['roles'])->get();
        $user->syncRoles($roles);
        $user->clearBrandColorCache();

        $user->load('roles');
        $user->makeHidden(['password', 'two_factor_secret', 'two_factor_recovery_codes']);

        return response()->json([
            'success' => true,
            'message' => 'Roles assigned successfully',
            'data' => [
                'user' => $user,
                'roles' => $user->roles,
            ],
        ], 201);
    }

    /**
     * Assign a single role to a user.
     * Requires: users.edit permission
     */
    public function assignRole(Request $request, User $user): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('users.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to assign roles.',
            ], 403);
        }

        $validated = $request->validate([
            'role_id' => 'required|exists:roles,id',
        ]);

        $role = Role::findOrFail($validated['role_id']);

        if ($user->hasRole($role->name)) {
            return response()->json([
                'success' => false,
                'message' => 'User already has this role',
            ], 400);
        }

        $user->assignRole($role);
        $user->clearBrandColorCache();
        $user->load('roles');
        $user->makeHidden(['password', 'two_factor_secret', 'two_factor_recovery_codes']);

        return response()->json([
            'success' => true,
            'message' => 'Role assigned successfully',
            'data' => [
                'user' => $user,
                'role' => $role,
            ],
        ], 201);
    }

    /**
     * Remove a role from a user.
     * Requires: users.edit permission
     */
    public function removeRole(Request $request, User $user): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('users.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to remove roles.',
            ], 403);
        }

        $validated = $request->validate([
            'role_id' => 'required|exists:roles,id',
        ]);

        $role = Role::findOrFail($validated['role_id']);

        if (!$user->hasRole($role->name)) {
            return response()->json([
                'success' => false,
                'message' => 'User does not have this role',
            ], 400);
        }

        $user->removeRole($role);
        $user->clearBrandColorCache();
        $user->load('roles');
        $user->makeHidden(['password', 'two_factor_secret', 'two_factor_recovery_codes']);

        return response()->json([
            'success' => true,
            'message' => 'Role removed successfully',
            'data' => [
                'user' => $user,
                'roles' => $user->roles,
            ],
        ]);
    }

    /**
     * Get user with roles and permissions.
     * Requires: users.view permission
     */
    public function show(Request $request, User $user): JsonResponse
    {
        // Check permission
        if (!$request->user()->can('users.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view user details.',
            ], 403);
        }

        $user->load(['roles.permissions', 'permissions']);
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
}

