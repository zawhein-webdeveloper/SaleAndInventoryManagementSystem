<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\Category;
use App\Models\Brand;
use App\Models\ProductPriceHistory;
use App\Models\Unit;
use Illuminate\Database\Seeder;

class ProductSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Get categories, brands, and units
        $categories = Category::all()->keyBy('code');
        $brands = Brand::all()->keyBy('code');
        $units = Unit::all()->keyBy('short_name');

        $products = [
            // Gold Products
            [
                'name' => '24K Gold Bar 100g',
                'code' => 'GOLD24K100G',
                'barcode' => 'GOLD24K100G001',
                'category_id' => $categories['GOLD']->id ?? null,
                'brand_id' => $brands['INHS']->id ?? null,
                'unit_id' => $units['G']->id ?? null,
                'cost_price' => '5500.00',
                'sale_price' => '6000.00',
                'alert_quantity' => 5,
                'image' => 'products/24K_Gold_Bar_100g_20251218_061751.jpeg',
                'description' => 'Pure 24 karat gold bar weighing 100 grams. Certified and hallmarked.',
            ],
            [
                'name' => '22K Gold Necklace',
                'code' => 'GOLD22KNECK',
                'barcode' => 'GOLD22KNECK001',
                'category_id' => $categories['NECK']->id ?? null,
                'brand_id' => $brands['TNSQ']->id ?? null,
                'unit_id' => $units['G']->id ?? null,
                'cost_price' => '4500.00',
                'sale_price' => '5200.00',
                'alert_quantity' => 3,
                'image' => 'products/24K_Gold_Bar_100g_20251218_061751.jpeg',
                'description' => 'Elegant 22 karat gold necklace with traditional design.',
            ],
        ];

        foreach ($products as $productData) {
            // Skip if required relationships don't exist
            if (!$productData['category_id'] || !$productData['unit_id']) {
                continue;
            }

            $product = Product::firstOrCreate(
                ['code' => $productData['code']],
                $productData
            );
            ProductPriceHistory::create(
                [
                    'product_id' => $product->id,
                    'old_cost_price' => null,
                    'new_cost_price' => $productData['cost_price'] ?? 0,
                    'old_sale_price' => null,
                    'new_sale_price' => $productData['sale_price'] ?? 0,
                    'changed_by' => 1,
                    'change_reason' => 'Initial price set during seeding',
                ]
            );
        }

        $this->command->info('Products seeded successfully!');
    }
}
