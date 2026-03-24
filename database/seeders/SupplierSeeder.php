<?php

namespace Database\Seeders;

use App\Models\Supplier;
use Illuminate\Database\Seeder;

class SupplierSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $suppliers = [
            [
                'name' => 'John Smith',
                'phone' => '+1-555-0101',
                'company_name' => 'Smith Jewelry Supply Co.',
                'address' => '123 Main Street, New York, NY 10001, USA',
            ],
            [
                'name' => 'Sarah Johnson',
                'phone' => '+1-555-0102',
                'company_name' => 'Johnson Gold Trading',
                'address' => '456 Broadway, Los Angeles, CA 90001, USA',
            ],
        ];

        foreach ($suppliers as $supplierData) {
            Supplier::firstOrCreate(
                ['phone' => $supplierData['phone']],
                [
                    'name' => $supplierData['name'],
                    'phone' => $supplierData['phone'],
                    'company_name' => $supplierData['company_name'],
                    'address' => $supplierData['address'],
                ]
            );
        }

        $this->command->info('Suppliers seeded successfully!');
    }
}
