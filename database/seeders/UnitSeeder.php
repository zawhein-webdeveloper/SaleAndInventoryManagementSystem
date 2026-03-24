<?php

namespace Database\Seeders;

use App\Models\Unit;
use Illuminate\Database\Seeder;

class UnitSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $units = [
            [
                'name' => 'Kilogram',
                'short_name' => 'KG',
            ],
            [
                'name' => 'Gram',
                'short_name' => 'G',
            ],
            [
                'name' => 'Pound',
                'short_name' => 'LB',
            ],
            [
                'name' => 'Ounce',
                'short_name' => 'OZ',
            ],
            [
                'name' => 'Piece',
                'short_name' => 'PC',
            ],
            [
                'name' => 'Pieces',
                'short_name' => 'PCS',
            ],
            [
                'name' => 'Liter',
                'short_name' => 'L',
            ],
            [
                'name' => 'Milliliter',
                'short_name' => 'ML',
            ],
            [
                'name' => 'Gallon',
                'short_name' => 'GAL',
            ],
            [
                'name' => 'Meter',
                'short_name' => 'M',
            ],
            [
                'name' => 'Centimeter',
                'short_name' => 'CM',
            ],
            [
                'name' => 'Inch',
                'short_name' => 'IN',
            ],
            [
                'name' => 'Foot',
                'short_name' => 'FT',
            ],
            [
                'name' => 'Yard',
                'short_name' => 'YD',
            ],
            [
                'name' => 'Square Meter',
                'short_name' => 'SQ M',
            ],
            [
                'name' => 'Square Foot',
                'short_name' => 'SQ FT',
            ],
            [
                'name' => 'Cubic Meter',
                'short_name' => 'CBM',
            ],
            [
                'name' => 'Box',
                'short_name' => 'BOX',
            ],
            [
                'name' => 'Carton',
                'short_name' => 'CTN',
            ],
            [
                'name' => 'Pack',
                'short_name' => 'PK',
            ],
            [
                'name' => 'Dozen',
                'short_name' => 'DZ',
            ],
            [
                'name' => 'Set',
                'short_name' => 'SET',
            ],
            [
                'name' => 'Pair',
                'short_name' => 'PR',
            ],
            [
                'name' => 'Roll',
                'short_name' => 'RL',
            ],
            [
                'name' => 'Bundle',
                'short_name' => 'BDL',
            ],
        ];

        foreach ($units as $unitData) {
            Unit::firstOrCreate(
                ['short_name' => $unitData['short_name']],
                [
                    'name' => $unitData['name'],
                    'short_name' => $unitData['short_name'],
                ]
            );
        }

        $this->command->info('Units seeded successfully!');
    }
}
