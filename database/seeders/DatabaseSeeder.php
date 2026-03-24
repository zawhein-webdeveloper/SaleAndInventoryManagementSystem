<?php

namespace Database\Seeders;

use App\Models\User;
// use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Seed roles, permissions, and admin user
        $this->call([
            RolePermissionSeeder::class,
            WarehouseSeeder::class,
            CategorySeeder::class,
            BrandSeeder::class,
            UnitSeeder::class,
            SupplierSeeder::class,
            // CustomerSeeder::class,
            ExpenseCategorySeeder::class,
            ProductSeeder::class,
        ]);

        // Optionally create additional test users
        // User::factory(10)->create();
    }
}
