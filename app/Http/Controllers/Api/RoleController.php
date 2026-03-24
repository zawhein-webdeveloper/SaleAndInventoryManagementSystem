<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Illuminate\Support\Facades\Cache;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;

class RoleController extends Controller
{
    /**
     * @var string[]
     */
    private array $brandColors;

    public function __construct()
    {
        $this->brandColors = config('theme.brand_colors', ['blue', 'green', 'yellow', 'orange', 'violet']);
    }

    /**
     * Display a listing of roles.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Role::query();

        // Search by name
        if ($request->has('search')) {
            $query->where('name', 'like', '%' . $request->search . '%');
        }

        // Include permissions
        if ($request->boolean('with_permissions')) {
            $query->with('permissions');
        }

        $roles = $query->orderBy('name')->paginate($request->get('per_page', 15));

        return response()->json([
            'success' => true,
            'data' => $roles->items(),
            'meta' => [
                'current_page' => $roles->currentPage(),
                'from' => $roles->firstItem(),
                'last_page' => $roles->lastPage(),
                'per_page' => $roles->perPage(),
                'to' => $roles->lastItem(),
                'total' => $roles->total(),
            ],
        ]);
    }

    /**
     * Store a newly created role.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:roles,name',
            'guard_name' => 'sometimes|string|max:255',
            'permissions' => 'sometimes|array',
            'permissions.*' => 'exists:permissions,id',
            'brand_color' => ['sometimes', 'string', Rule::in($this->brandColors)],
        ]);

        $role = Role::create([
            'name' => $validated['name'],
            'guard_name' => $validated['guard_name'] ?? 'web',
        ]);

        if (isset($validated['brand_color'])) {
            $role->brand_color = $validated['brand_color'];
            $role->save();
        }

        // Assign permissions if provided
        if (isset($validated['permissions'])) {
            $permissions = Permission::whereIn('id', $validated['permissions'])->get();
            $role->syncPermissions($permissions);
        }

        $role->load('permissions');

        return response()->json([
            'success' => true,
            'message' => 'Role created successfully',
            'data' => $role,
        ], 201);
    }

    /**
     * Display the specified role.
     */
    public function show(Role $role): JsonResponse
    {
        $role->load('permissions');

        return response()->json([
            'success' => true,
            'data' => $role,
        ]);
    }

    /**
     * Update the specified role.
     */
    public function update(Request $request, Role $role): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'sometimes|string|max:255|unique:roles,name,' . $role->id,
            'guard_name' => 'sometimes|string|max:255',
            'permissions' => 'sometimes|array',
            'permissions.*' => 'exists:permissions,id',
            'brand_color' => ['sometimes', 'string', Rule::in($this->brandColors)],
        ]);

        $originalBrand = $role->brand_color;

        if (isset($validated['name'])) {
            $role->name = $validated['name'];
        }

        if (isset($validated['guard_name'])) {
            $role->guard_name = $validated['guard_name'];
        }

        if (isset($validated['brand_color'])) {
            $role->brand_color = $validated['brand_color'];
        }

        $role->save();

        // Sync permissions if provided
        if (isset($validated['permissions'])) {
            $permissions = Permission::whereIn('id', $validated['permissions'])->get();
            $role->syncPermissions($permissions);
        }

        $role->load('permissions');

        if (isset($validated['brand_color']) && $validated['brand_color'] !== $originalBrand) {
            $this->forgetUsersBrandColorCache($role);
        }

        return response()->json([
            'success' => true,
            'message' => 'Role updated successfully',
            'data' => $role,
        ]);
    }

    /**
     * Remove the specified role.
     */
    public function destroy(Role $role): JsonResponse
    {
        $this->forgetUsersBrandColorCache($role);
        $role->delete();

        return response()->json([
            'success' => true,
            'message' => 'Role deleted successfully',
        ]);
    }

    /**
     * Clear cached brand colors for users belonging to the role.
     */
    private function forgetUsersBrandColorCache(Role $role): void
    {
        $role->users()->each(function ($user) {
            Cache::forget("user_brand_color_{$user->id}");
        });
    }
}
