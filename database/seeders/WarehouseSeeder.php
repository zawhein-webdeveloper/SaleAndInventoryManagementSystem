<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Warehouse;
use Illuminate\Database\Seeder;

class WarehouseSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $this->command->info('Creating warehouses...');
        $warehouses = $this->createWarehouses();
        $this->assignWarehousesToUsers($warehouses);
        $this->command->info('Warehouses seeded successfully!');
    }

    /**
     * Create warehouses
     */
    private function createWarehouses(): array
    {
        $warehousesData = [
            [
                'name' => 'Main Warehouse',
                'phone' => '+1-555-0100',
                'address' => '123 Main Street, City, State 12345',
            ],
            // [
            //     'name' => 'North Warehouse',
            //     'phone' => '+1-555-0101',
            //     'address' => '456 North Avenue, City, State 12346',
            // ],
            // [
            //     'name' => 'South Warehouse',
            //     'phone' => '+1-555-0102',
            //     'address' => '789 South Boulevard, City, State 12347',
            // ],
            // [
            //     'name' => 'East Distribution Center',
            //     'phone' => '+1-555-0103',
            //     'address' => '321 East Road, City, State 12348',
            // ],
            // [
            //     'name' => 'West Distribution Center',
            //     'phone' => '+1-555-0104',
            //     'address' => '654 West Drive, City, State 12349',
            // ],
        ];

        $createdWarehouses = [];

        foreach ($warehousesData as $warehouseData) {
            $warehouse = Warehouse::firstOrCreate(
                ['name' => $warehouseData['name']],
                $warehouseData
            );
            $createdWarehouses[] = $warehouse;

            if ($warehouse->wasRecentlyCreated) {
                $this->command->info("  Created warehouse: {$warehouse->name}");
            } else {
                $this->command->info("  Warehouse already exists: {$warehouse->name}");
            }
        }

        $this->command->info('Created ' . count($createdWarehouses) . ' warehouses.');

        return $createdWarehouses;
    }

    /**
     * Assign warehouses to users
     */
    private function assignWarehousesToUsers(array $warehouses): void
    {
        $users = User::all();

        if ($users->isEmpty()) {
            $this->command->warn('No users found. Please run RolePermissionSeeder first to create users.');
            return;
        }

        $adminUser = User::whereHas('roles', function ($query) {
            $query->where('name', 'admin');
        })->first();

        if ($adminUser) {
            $this->assignWarehousesToUser($adminUser, $warehouses, $warehouses[0]);
            $this->command->info("Assigned all warehouses to admin user: {$adminUser->email}");
        }

        foreach ($users as $user) {
            if ($adminUser && $user->id === $adminUser->id) {
                continue;
            }

            $warehouseCollection = collect($warehouses);
            $numWarehouses = min(3, max(1, count($warehouses)));
            $assignedWarehouses = $warehouseCollection->random($numWarehouses);
            if (!is_array($assignedWarehouses)) {
                $assignedWarehouses = [$assignedWarehouses];
            }

            $defaultWarehouse = $assignedWarehouses[0];

            $this->assignWarehousesToUser($user, $assignedWarehouses, $defaultWarehouse);
            $this->command->info("Assigned " . count($assignedWarehouses) . " warehouse(s) to user: {$user->email}");
        }
    }

    /**
     * Assign warehouses to a specific user
     */
    private function assignWarehousesToUser(User $user, $warehouses, ?Warehouse $defaultWarehouse = null): void
    {
        $warehouseData = [];

        foreach ($warehouses as $warehouse) {
            $warehouseData[$warehouse->id] = [
                'is_default' => ($defaultWarehouse && $warehouse->id === $defaultWarehouse->id),
            ];
        }

        $user->warehouses()->sync($warehouseData);

        if ($defaultWarehouse) {
            $user->update(['default_warehouse_id' => $defaultWarehouse->id]);
        }
    }
}
