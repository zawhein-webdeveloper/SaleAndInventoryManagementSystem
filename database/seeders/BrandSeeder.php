<?php

namespace Database\Seeders;

use App\Models\Brand;
use Illuminate\Database\Seeder;

class BrandSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $brands = [
            [
                'name' => 'Tanishq',
                'code' => 'TNSQ',
            ],
            [
                'name' => 'Kalyan Jewellers',
                'code' => 'KLYN',
            ],
            // [
            //     'name' => 'Malabar Gold',
            //     'code' => 'MLBR',
            // ],
            // [
            //     'name' => 'PC Jeweller',
            //     'code' => 'PCJW',
            // ],
            // [
            //     'name' => 'Reliance Jewels',
            //     'code' => 'RLJC',
            // ],
            // [
            //     'name' => 'Senco Gold',
            //     'code' => 'SNCO',
            // ],
            // [
            //     'name' => 'Joyalukkas',
            //     'code' => 'JOYL',
            // ],
            // [
            //     'name' => 'TBZ',
            //     'code' => 'TBZJ',
            // ],
            // [
            //     'name' => 'Orra',
            //     'code' => 'ORRA',
            // ],
            // [
            //     'name' => 'CaratLane',
            //     'code' => 'CRTL',
            // ],
            // [
            //     'name' => 'Bluestone',
            //     'code' => 'BLST',
            // ],
            // [
            //     'name' => 'GIVA',
            //     'code' => 'GIVA',
            // ],
            // [
            //     'name' => 'Titan',
            //     'code' => 'TITN',
            // ],
            // [
            //     'name' => 'Mia by Tanishq',
            //     'code' => 'MIAT',
            // ],
            // [
            //     'name' => 'Goldiam',
            //     'code' => 'GLDM',
            // ],
            // [
            //     'name' => 'Candere',
            //     'code' => 'CNDR',
            // ],
            // [
            //     'name' => 'Melorra',
            //     'code' => 'MLRR',
            // ],
            // [
            //     'name' => 'In-house',
            //     'code' => 'INHS',
            // ],
        ];

        foreach ($brands as $brandData) {
            Brand::firstOrCreate(
                ['code' => $brandData['code']],
                [
                    'name' => $brandData['name'],
                    'code' => $brandData['code'],
                    'image' => null,
                ]
            );
        }

        $this->command->info('Brands seeded successfully!');
    }
}
