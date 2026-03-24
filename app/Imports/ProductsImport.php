<?php

namespace App\Imports;

use App\Models\Product;
use App\Models\Category;
use App\Models\Brand;
use App\Models\Unit;
use Maatwebsite\Excel\Concerns\ToModel;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithValidation;
use Maatwebsite\Excel\Concerns\WithBatchInserts;
use Maatwebsite\Excel\Concerns\WithChunkReading;
use Maatwebsite\Excel\Concerns\SkipsOnFailure;
use Maatwebsite\Excel\Concerns\SkipsFailures;
use Maatwebsite\Excel\Validators\Failure;
use Illuminate\Support\Str;

class ProductsImport implements ToModel, WithHeadingRow, WithValidation, WithBatchInserts, WithChunkReading, SkipsOnFailure
{
    use SkipsFailures;

    private $importedCount = 0;
    private $failedCount = 0;
    private $errors = [];
    private $createdCategories = [];
    private $createdBrands = [];
    private $createdUnits = [];

    public function model(array $row)
    {
        try {
            $name = $this->getValue($row, ['name', 'Name', 'NAME']);
            $code = $this->getValue($row, ['code', 'Code', 'CODE']);
            $barcode = $this->getValue($row, ['barcode', 'Barcode', 'BARCODE']);
            $categoryName = $this->getValue($row, ['category', 'Category', 'CATEGORY']);
            $brandName = $this->getValue($row, ['brand', 'Brand', 'BRAND']);
            $unitName = $this->getValue($row, ['unit', 'Unit', 'UNIT']);
            $costPrice = $this->getValue($row, ['cost_price', 'Cost Price', 'COST PRICE', 'costprice']);
            $salePrice = $this->getValue($row, ['sale_price', 'Sale Price', 'SALE PRICE', 'saleprice']);
            $alertQuantity = $this->getValue($row, ['alert_quantity', 'Alert Quantity', 'ALERT QUANTITY', 'alertquantity'], 10);
            $description = $this->getValue($row, ['description', 'Description', 'DESCRIPTION']);
            if (empty($name) || empty($code)) {
                $this->failedCount++;
                $this->errors[] = "Row " . ($this->importedCount + $this->failedCount) . ": Name and Code are required";
                return null;
            }
            $category = null;
            if (!empty($categoryName)) {
                $category = Category::where('name', $categoryName)->first();
                if (!$category) {
                    $categoryCode = strtoupper(Str::slug($categoryName, ''));
                    $counter = 1;
                    $originalCode = $categoryCode;
                    while (Category::where('code', $categoryCode)->exists()) {
                        $categoryCode = $originalCode . $counter;
                        $counter++;
                    }
                    $category = Category::create([
                        'name' => $categoryName,
                        'code' => $categoryCode,
                    ]);
                    if (!in_array($categoryName, $this->createdCategories)) {
                        $this->createdCategories[] = $categoryName;
                    }
                }
            } else {
                $this->failedCount++;
                $this->errors[] = "Row " . ($this->importedCount + $this->failedCount) . ": Category is required";
                return null;
            }
            $brand = null;
            if (!empty($brandName)) {
                $brand = Brand::where('name', $brandName)->first();
                if (!$brand) {
                    $brand = Brand::create([
                        'name' => $brandName,
                        'code' => null,
                    ]);
                    if (!in_array($brandName, $this->createdBrands)) {
                        $this->createdBrands[] = $brandName;
                    }
                }
            }
            $unit = null;
            if (!empty($unitName)) {
                $unit = Unit::where('name', $unitName)
                    ->orWhere('short_name', $unitName)
                    ->first();
                if (!$unit) {
                    $shortName = strlen($unitName) <= 3 ? strtoupper($unitName) : strtoupper(substr($unitName, 0, 3));
                    $counter = 1;
                    $originalShortName = $shortName;
                    while (Unit::where('short_name', $shortName)->exists()) {
                        $shortName = $originalShortName . $counter;
                        $counter++;
                    }
                    $unit = Unit::create([
                        'name' => $unitName,
                        'short_name' => $shortName,
                    ]);
                    if (!in_array($unitName, $this->createdUnits)) {
                        $this->createdUnits[] = $unitName;
                    }
                }
            } else {
                $this->failedCount++;
                $this->errors[] = "Row " . ($this->importedCount + $this->failedCount) . ": Unit is required";
                return null;
            }
            $existingProduct = Product::where('code', $code)->first();
            if ($existingProduct) {
                $existingProduct->update([
                    'name' => $name,
                    'barcode' => $barcode ?: $code,
                    'category_id' => $category->id,
                    'brand_id' => $brand?->id,
                    'unit_id' => $unit->id,
                    'cost_price' => $this->parseDecimal($costPrice),
                    'sale_price' => $this->parseDecimal($salePrice),
                    'alert_quantity' => (int) $alertQuantity,
                    'description' => $description,
                ]);
                $this->importedCount++;
                return null;
            }
            $this->importedCount++;
            return new Product([
                'name' => $name,
                'code' => $code,
                'barcode' => $barcode ?: $code,
                'category_id' => $category->id,
                'brand_id' => $brand?->id,
                'unit_id' => $unit->id,
                'cost_price' => $this->parseDecimal($costPrice),
                'sale_price' => $this->parseDecimal($salePrice),
                'alert_quantity' => (int) $alertQuantity,
                'description' => $description,
            ]);
        } catch (\Exception $e) {
            $this->failedCount++;
            $this->errors[] = "Row " . ($this->importedCount + $this->failedCount) . ": " . $e->getMessage();
            return null;
        }
    }

    public function rules(): array
    {
        return [
            'name' => 'required|string|max:255',
            'code' => 'required|string|max:255',
        ];
    }

    public function batchSize(): int
    {
        return 100;
    }

    public function chunkSize(): int
    {
        return 100;
    }

    public function getImportedCount(): int
    {
        return $this->importedCount;
    }

    public function getFailedCount(): int
    {
        return $this->failedCount;
    }

    public function getErrors(): array
    {
        return $this->errors;
    }

    public function getCreatedCategories(): array
    {
        return $this->createdCategories;
    }

    public function getCreatedBrands(): array
    {
        return $this->createdBrands;
    }

    public function getCreatedUnits(): array
    {
        return $this->createdUnits;
    }

    private function getValue(array $row, array $keys, $default = null)
    {
        foreach ($keys as $key) {
            if (isset($row[$key])) {
                return $row[$key];
            }
            foreach ($row as $rowKey => $value) {
                if (strtolower(trim($rowKey)) === strtolower(trim($key))) {
                    return $value;
                }
            }
        }
        return $default;
    }

    private function parseDecimal($value)
    {
        if (empty($value)) {
            return 0;
        }
        $value = preg_replace('/[^\d.,-]/', '', $value);
        $value = str_replace(',', '.', $value);
        return (float) $value;
    }
}
