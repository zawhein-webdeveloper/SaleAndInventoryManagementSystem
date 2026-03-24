<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;

class RolePermissionSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Reset cached roles and permissions
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        $this->command->info('Creating roles and permissions...');

        // Create all permissions
        $permissions = $this->createPermissions();

        // Create roles
        $roles = $this->createRoles();

        // Assign permissions to roles
        $this->assignPermissionsToRoles($roles, $permissions);

        // Create default admin user
        $adminUser = $this->createAdminUser();

        // Assign admin role to admin user
        if ($adminUser && isset($roles['admin'])) {
            $adminUser->assignRole($roles['admin']);
            $this->command->info("Admin role assigned to admin user.");
        }

        $this->command->info('Roles and permissions seeded successfully!');
    }

    /**
     * Create all permissions
     */
    private function createPermissions(): array
    {
        $permissions = [
            // User Management
            'users.view',
            'users.create',
            'users.edit',
            'users.delete',

            // Warehouse Management
            'warehouses.view',
            'warehouses.view.all', // Can view all warehouses regardless of assignment
            'warehouses.create',
            'warehouses.edit',
            'warehouses.delete',

            // Product Management (for future use)
            'products.view',
            'products.create',
            'products.edit',
            'products.delete',

            // Category Management
            'categories.view',
            'categories.create',
            'categories.edit',
            'categories.delete',

            // Brand Management
            'brands.view',
            'brands.create',
            'brands.edit',
            'brands.delete',

            // Unit Management
            'units.view',
            'units.create',
            'units.edit',
            'units.delete',

            // Sales Management (for future use)
            'sales.view',
            'sales.create',
            'sales.edit',
            'sales.delete',

            'sale-return.view',
            'sale-return.create',
            'sale-return.edit',
            'sale-return.delete',

            // Purchase Management (for future use)
            'purchases.view',
            'purchases.create',
            'purchases.edit',
            'purchases.delete',

            // Customer Management (for future use)
            'customers.view',
            'customers.create',
            'customers.edit',
            'customers.delete',

            // Supplier Management (for future use)
            'suppliers.view',
            'suppliers.create',
            'suppliers.edit',
            'suppliers.delete',

            // Sale Return Management
            'sale-returns.view',
            'sale-returns.create',
            'sale-returns.edit',
            'sale-returns.delete',

            // Purchase Return Management
            'purchase-returns.view',
            'purchase-returns.create',
            'purchase-returns.edit',
            'purchase-returns.delete',

            // Expense Management
            'expenses.view',
            'expenses.create',
            'expenses.edit',
            'expenses.delete',

            // Expense Category Management
            'expense-categories.view',
            'expense-categories.create',
            'expense-categories.edit',
            'expense-categories.delete',

            // Role & Permission Management
            'roles.view',
            'roles.create',
            'roles.edit',
            'roles.delete',

            'permissions.view',
            'permissions.create',
            'permissions.edit',
            'permissions.delete',

            // Dashboard
            'dashboard.view',

            // Reports (for future use)
            'reports.view',
            'reports.export',

            // Settings (for future use)
            'settings.view',
            'settings.edit',

            // UI customization
            'ui.customize',
        ];

        $createdPermissions = [];

        foreach ($permissions as $permission) {
            $perm = Permission::firstOrCreate(
                ['name' => $permission, 'guard_name' => 'web'],
                ['name' => $permission, 'guard_name' => 'web']
            );
            $createdPermissions[$permission] = $perm;
        }

        $this->command->info('Created ' . count($permissions) . ' permissions.');

        return $createdPermissions;
    }

    /**
     * Create default roles
     */
    private function createRoles(): array
    {
        $roles = [
            'admin' => [
                'name' => 'admin',
                'description' => 'Full system access - can manage everything',
                'brand_color' => 'blue',
            ],
            'manager' => [
                'name' => 'manager',
                'description' => 'Can manage inventory, sales, and purchases',
                'brand_color' => 'green',
            ],
            'staff' => [
                'name' => 'staff',
                'description' => 'Can view and create sales/purchases',
                'brand_color' => 'orange',
            ],
            'viewer' => [
                'name' => 'viewer',
                'description' => 'Read-only access to view data',
                'brand_color' => 'violet',
            ],
        ];

        $createdRoles = [];

        foreach ($roles as $key => $roleData) {
            $role = Role::firstOrCreate(
                ['name' => $roleData['name'], 'guard_name' => 'web'],
                ['name' => $roleData['name'], 'guard_name' => 'web']
            );
            if (isset($roleData['brand_color'])) {
                $role->brand_color = $roleData['brand_color'];
                $role->save();
            }
            $createdRoles[$key] = $role;
        }

        $this->command->info('Created ' . count($roles) . ' roles.');

        return $createdRoles;
    }

    /**
     * Assign permissions to roles
     */
    private function assignPermissionsToRoles(array $roles, array $permissions): void
    {
        // Admin - All permissions
        if (isset($roles['admin'])) {
            $roles['admin']->syncPermissions(array_values($permissions));
            $this->command->info('Admin role: All permissions assigned.');
        }

        // Manager - Inventory, Sales, Purchases, Customers, Suppliers
        if (isset($roles['manager'])) {
            $managerPermissions = [
                'warehouses.view',
                'warehouses.view.all',
                'warehouses.create',
                'warehouses.edit',
                'warehouses.delete',
                'products.view',
                'products.create',
                'products.edit',
                'products.delete',
                'categories.view',
                'categories.create',
                'categories.edit',
                'categories.delete',
                'brands.view',
                'brands.create',
                'brands.edit',
                'brands.delete',
                'units.view',
                'units.create',
                'units.edit',
                'units.delete',
                'sales.view',
                'sales.create',
                'sales.edit',
                'sales.delete',
                'purchases.view',
                'purchases.create',
                'purchases.edit',
                'purchases.delete',
                'customers.view',
                'customers.create',
                'customers.edit',
                'customers.delete',
                'suppliers.view',
                'suppliers.create',
                'suppliers.edit',
                'suppliers.delete',
                'sale-returns.view',
                'sale-returns.create',
                'sale-returns.edit',
                'sale-returns.delete',
                'purchase-returns.view',
                'purchase-returns.create',
                'purchase-returns.edit',
                'purchase-returns.delete',
                'expenses.view',
                'expenses.create',
                'expenses.edit',
                'expenses.delete',
                'expense-categories.view',
                'expense-categories.create',
                'expense-categories.edit',
                'expense-categories.delete',
                'dashboard.view',
                'reports.view',
            ];

            $managerPerms = array_filter($permissions, function ($key) use ($managerPermissions) {
                return in_array($key, $managerPermissions);
            }, ARRAY_FILTER_USE_KEY);

            $roles['manager']->syncPermissions(array_values($managerPerms));
            $this->command->info('Manager role: Inventory and sales permissions assigned.');
        }

        // Staff - View and Create Sales/Purchases
        if (isset($roles['staff'])) {
            $staffPermissions = [
                'warehouses.view',
                'products.view',
                'categories.view',
                'brands.view',
                'units.view',
                'sales.view',
                'sales.create',
                'purchases.view',
                'purchases.create',
                'customers.view',
                'customers.create',
                'suppliers.view',
                'suppliers.create',
                'sale-returns.view',
                'sale-returns.create',
                'purchase-returns.view',
                'purchase-returns.create',
                'expenses.view',
                'expenses.create',
                'expense-categories.view',
                'dashboard.view',
            ];

            $staffPerms = array_filter($permissions, function ($key) use ($staffPermissions) {
                return in_array($key, $staffPermissions);
            }, ARRAY_FILTER_USE_KEY);

            $roles['staff']->syncPermissions(array_values($staffPerms));
            $this->command->info('Staff role: View and create permissions assigned.');
        }

        // Viewer - Read-only access
        if (isset($roles['viewer'])) {
            $viewerPermissions = [
                'warehouses.view',
                'products.view',
                'categories.view',
                'brands.view',
                'units.view',
                'sales.view',
                'purchases.view',
                'customers.view',
                'suppliers.view',
                'sale-returns.view',
                'purchase-returns.view',
                'expenses.view',
                'expense-categories.view',
                'dashboard.view',
                'reports.view',
            ];

            $viewerPerms = array_filter($permissions, function ($key) use ($viewerPermissions) {
                return in_array($key, $viewerPermissions);
            }, ARRAY_FILTER_USE_KEY);

            $roles['viewer']->syncPermissions(array_values($viewerPerms));
            $this->command->info('Viewer role: Read-only permissions assigned.');
        }
    }

    /**
     * Create default admin user
     */
    private function createAdminUser(): ?User
    {
        $adminEmail = env('ADMIN_EMAIL', 'admin@gmail.com');
        $adminPassword = env('ADMIN_PASSWORD', 'password');

        $adminUser = User::firstOrCreate(
            ['email' => $adminEmail],
            [
                'name' => 'Administrator',
                'email' => $adminEmail,
                'password' => Hash::make($adminPassword),
                'language' => 'en',
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );

        if ($adminUser->wasRecentlyCreated) {
            $this->command->info("Admin user created:");
            $this->command->info("  Email: {$adminEmail}");
            $this->command->info("  Password: {$adminPassword}");
            $this->command->warn("  ⚠️  Please change the default password after first login!");
        } else {
            $this->command->info("Admin user already exists: {$adminEmail}");
        }

        return $adminUser;
    }
}
