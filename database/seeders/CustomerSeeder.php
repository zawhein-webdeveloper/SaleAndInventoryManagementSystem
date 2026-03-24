<?php

namespace Database\Seeders;

use App\Models\Customer;
use Illuminate\Database\Seeder;

class CustomerSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $this->command->info('Creating customers...');

        $customers = [
            [
                'name' => 'John Smith',
                'phone' => '+1-555-1001',
                'address' => '123 Main Street, City, State 12345',
                'balance' => 0.00,
            ],
            [
                'name' => 'Sarah Johnson',
                'phone' => '+1-555-1002',
                'address' => '456 Oak Avenue, City, State 12346',
                'balance' => 0.00,
            ],
            [
                'name' => 'Michael Brown',
                'phone' => '+1-555-1003',
                'address' => '789 Pine Road, City, State 12347',
                'balance' => 0.00,
            ],
            [
                'name' => 'Emily Davis',
                'phone' => '+1-555-1004',
                'address' => '321 Elm Street, City, State 12348',
                'balance' => 0.00,
            ],
            [
                'name' => 'David Wilson',
                'phone' => '+1-555-1005',
                'address' => '654 Maple Drive, City, State 12349',
                'balance' => 0.00,
            ],
            [
                'name' => 'Jessica Martinez',
                'phone' => '+1-555-1006',
                'address' => '987 Cedar Lane, City, State 12350',
                'balance' => 0.00,
            ],
            [
                'name' => 'Robert Taylor',
                'phone' => '+1-555-1007',
                'address' => '147 Birch Boulevard, City, State 12351',
                'balance' => 0.00,
            ],
            [
                'name' => 'Amanda Anderson',
                'phone' => '+1-555-1008',
                'address' => '258 Spruce Court, City, State 12352',
                'balance' => 0.00,
            ],
            [
                'name' => 'Christopher Thomas',
                'phone' => '+1-555-1009',
                'address' => '369 Willow Way, City, State 12353',
                'balance' => 0.00,
            ],
            [
                'name' => 'Lisa Jackson',
                'phone' => '+1-555-1010',
                'address' => '741 Ash Street, City, State 12354',
                'balance' => 0.00,
            ],
        ];

        foreach ($customers as $customerData) {
            Customer::firstOrCreate(
                ['name' => $customerData['name'], 'phone' => $customerData['phone']],
                $customerData
            );
        }

        $this->command->info('Created ' . count($customers) . ' customers.');
    }
}

