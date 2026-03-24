<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Log;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\WarehouseSeeder;
use Database\Seeders\CategorySeeder;
use Database\Seeders\BrandSeeder;
use Database\Seeders\UnitSeeder;
use Database\Seeders\SupplierSeeder;
use Database\Seeders\CustomerSeeder;
use Database\Seeders\ExpenseCategorySeeder;
use Database\Seeders\ProductSeeder;

class SeederController extends Controller
{
    /**
     * Run all database seeders
     */
    public function runAll(Request $request)
    {
        try {
            // Use Artisan to run seeders (handles command object properly)
            Artisan::call('db:seed', [
                '--class' => DatabaseSeeder::class,
                '--force' => true,
            ]);

            $output = Artisan::output();

            return response()->json([
                'success' => true,
                'message' => 'All seeders executed successfully',
                'output' => $output,
            ]);
        } catch (\Exception $e) {
            Log::error('Seeder error: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to run seeders: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Run a specific seeder
     */
    public function runSpecific(Request $request, string $seederName)
    {
        try {
            $seederClass = $this->getSeederClass($seederName);

            if (!$seederClass) {
                return response()->json([
                    'success' => false,
                    'message' => 'Seeder not found: ' . $seederName,
                ], 404);
            }

            // Use Artisan to run the specific seeder
            Artisan::call('db:seed', [
                '--class' => $seederClass,
                '--force' => true,
            ]);

            $output = Artisan::output();

            return response()->json([
                'success' => true,
                'message' => "Seeder '{$seederName}' executed successfully",
                'output' => $output,
            ]);
        } catch (\Exception $e) {
            Log::error('Seeder error: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to run seeder: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get list of available seeders
     */
    public function list()
    {
        $seeders = [
            'database' => 'DatabaseSeeder (runs all seeders)',
            'role-permission' => 'RolePermissionSeeder',
            'warehouse' => 'WarehouseSeeder',
            'category' => 'CategorySeeder',
            'brand' => 'BrandSeeder',
            'unit' => 'UnitSeeder',
            'supplier' => 'SupplierSeeder',
            'customer' => 'CustomerSeeder',
            'expense-category' => 'ExpenseCategorySeeder',
            'product' => 'ProductSeeder',
        ];

        return response()->json([
            'success' => true,
            'data' => $seeders,
        ]);
    }

    /**
     * Map seeder name to class
     */
    private function getSeederClass(string $seederName): ?string
    {
        $mapping = [
            'database' => DatabaseSeeder::class,
            'role-permission' => RolePermissionSeeder::class,
            'warehouse' => WarehouseSeeder::class,
            'category' => CategorySeeder::class,
            'brand' => BrandSeeder::class,
            'unit' => UnitSeeder::class,
            'supplier' => SupplierSeeder::class,
            'customer' => CustomerSeeder::class,
            'expense-category' => ExpenseCategorySeeder::class,
            'product' => ProductSeeder::class,
        ];

        return $mapping[$seederName] ?? null;
    }
}
