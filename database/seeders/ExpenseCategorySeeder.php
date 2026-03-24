<?php

namespace Database\Seeders;

use App\Models\ExpenseCategory;
use Illuminate\Database\Seeder;

class ExpenseCategorySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $this->command->info('Creating expense categories...');

        $categories = [
            [
                'name' => 'အိမ်ငှားရမ်းခ/ဆိုင်ခန်းငှားရမ်းခ',
                'code' => 'RENT',
            ],
            [
                'name' => 'အထွေထွေသုံးစွဲစရိတ် (မီး၊ ရေ၊ ဖုန်း)',
                'code' => 'UTIL',
            ],
            [
                'name' => 'ဝန်ထမ်းလစာများ',
                'code' => 'SAL',
            ],
            [
                'name' => 'သယ်ယူပို့ဆောင်ရေးစရိတ်',
                'code' => 'TRANS',
            ],
            [
                'name' => 'စျေးကွက်မြှင့်တင်ရေးစရိတ်',
                'code' => 'MKT',
            ],
            [
                'name' => 'ပြုပြင်ထိန်းသိမ်းမှုစရိတ်',
                'code' => 'MAINT',
            ],
            [
                'name' => 'အာမခံကြေး',
                'code' => 'INS',
            ],
            [
                'name' => 'ရုံးသုံးပစ္စည်းစရိတ်',
                'code' => 'OFF',
            ],
            [
                'name' => 'ကျွမ်းကျင်ပညာရှင် ဝန်ဆောင်ခ',
                'code' => 'PROF',
            ],
            [
                'name' => 'လုံခြုံရေးစရိတ်',
                'code' => 'SEC',
            ],
            [
                'name' => 'ထုပ်ပိုးမှုစရိတ်',
                'code' => 'PKG',
            ],
            [
                'name' => 'ဘဏ်ဝန်ဆောင်ခများ',
                'code' => 'BANK',
            ],
            [
                'name' => 'အခွန်အခများ',
                'code' => 'TAX',
            ],
            [
                'name' => 'အထွေထွေစရိတ်',
                'code' => 'MISC',
            ],
        ];

        foreach ($categories as $categoryData) {
            ExpenseCategory::firstOrCreate(
                ['name' => $categoryData['name']],
                $categoryData
            );
        }

        $this->command->info('Created ' . count($categories) . ' expense categories.');
    }
}
