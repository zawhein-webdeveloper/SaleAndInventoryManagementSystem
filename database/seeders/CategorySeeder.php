<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $categories = [
            [
                'name' => 'Gold Jewelry',
                'code' => 'GOLD',
            ],
            // [
            //     'name' => 'Silver Jewelry',
            //     'code' => 'SLVR',
            // ],
            // [
            //     'name' => 'Diamond Jewelry',
            //     'code' => 'DMND',
            // ],
            // [
            //     'name' => 'Platinum Jewelry',
            //     'code' => 'PLAT',
            // ],
            // [
            //     'name' => 'Rings',
            //     'code' => 'RING',
            // ],
            [
                'name' => 'Necklaces',
                'code' => 'NECK',
            ],
            // [
            //     'name' => 'Earrings',
            //     'code' => 'EARR',
            // ],
            // [
            //     'name' => 'Bracelets',
            //     'code' => 'BRAC',
            // ],
            // [
            //     'name' => 'Pendants',
            //     'code' => 'PEND',
            // ],
            // [
            //     'name' => 'Chains',
            //     'code' => 'CHAN',
            // ],
            // [
            //     'name' => 'Bangles',
            //     'code' => 'BNGL',
            // ],
            // [
            //     'name' => 'Anklets',
            //     'code' => 'ANKL',
            // ],
            // [
            //     'name' => 'Brooches',
            //     'code' => 'BROC',
            // ],
            // [
            //     'name' => 'Cufflinks',
            //     'code' => 'CUFF',
            // ],
            // [
            //     'name' => 'Watches',
            //     'code' => 'WATC',
            // ],
            // [
            //     'name' => 'Gemstones',
            //     'code' => 'GEMS',
            // ],
            // [
            //     'name' => 'Pearls',
            //     'code' => 'PERL',
            // ],
            // [
            //     'name' => 'Coins & Bars',
            //     'code' => 'COIN',
            // ],
        ];

        foreach ($categories as $categoryData) {
            Category::firstOrCreate(
                ['code' => $categoryData['code']],
                [
                    'name' => $categoryData['name'],
                    'code' => $categoryData['code'],
                    'image' => null,
                ]
            );
        }

        $this->command->info('Categories seeded successfully!');
    }
}
