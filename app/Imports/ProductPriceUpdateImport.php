<?php

namespace App\Imports;

use App\Models\Product;
use App\Services\ProductPriceService;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\SkipsOnFailure;
use Maatwebsite\Excel\Concerns\SkipsFailures;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;

class ProductPriceUpdateImport implements ToCollection, WithHeadingRow, SkipsOnFailure
{
    use SkipsFailures;

    private ProductPriceService $productPriceService;
    private $updatedCount = 0;
    private $failedCount = 0;
    private $errors = [];

    public function __construct()
    {
        $this->productPriceService = app(ProductPriceService::class);
    }

    public function collection(Collection $rows)
    {
        foreach ($rows as $index => $row) {
            $lineNumber = $index + 2; // +2 because index starts at 0 and we skip header row

            try {
                // Get values with multiple possible column name variations
                $code = $this->getValue($row, ['code', 'Code', 'CODE', 'product_code', 'Product Code']);
                $oldCostPrice = $this->getValue($row, ['old_cost_price', 'Old Cost Price', 'OLD COST PRICE', 'old_cost', 'Old Cost']);
                $newCostPrice = $this->getValue($row, ['new_cost_price', 'New Cost Price', 'NEW COST PRICE', 'new_cost', 'New Cost']);
                $oldSalePrice = $this->getValue($row, ['old_sale_price', 'Old Sale Price', 'OLD SALE PRICE', 'old_sale', 'Old Sale']);
                $newSalePrice = $this->getValue($row, ['new_sale_price', 'New Sale Price', 'NEW SALE PRICE', 'new_sale', 'New Sale']);

                if (empty($code)) {
                    $this->failedCount++;
                    $this->errors[] = "Line {$lineNumber}: Product code is required";
                    continue;
                }

                $product = Product::where('code', $code)->first();
                if (!$product) {
                    $this->failedCount++;
                    $this->errors[] = "Line {$lineNumber}: Product with code '{$code}' not found";
                    continue;
                }

                // Validate old prices match current prices in database
                $hasCostPriceChange = !empty($newCostPrice) && $newCostPrice != '';
                $hasSalePriceChange = !empty($newSalePrice) && $newSalePrice != '';

                if ($hasCostPriceChange) {
                    $oldCostPriceParsed = $this->parseDecimal($oldCostPrice);
                    $currentCostPrice = (float) ($product->cost_price ?? 0);
                    
                    // Compare with small tolerance for floating point differences
                    if (abs($oldCostPriceParsed - $currentCostPrice) > 0.01) {
                        $this->failedCount++;
                        $this->errors[] = "Line {$lineNumber}: Old Cost Price ({$oldCostPriceParsed}) does not match current price in database ({$currentCostPrice}) for product '{$code}'";
                        continue;
                    }
                }

                if ($hasSalePriceChange) {
                    $oldSalePriceParsed = $this->parseDecimal($oldSalePrice);
                    $currentSalePrice = (float) ($product->sale_price ?? 0);
                    
                    // Compare with small tolerance for floating point differences
                    if (abs($oldSalePriceParsed - $currentSalePrice) > 0.01) {
                        $this->failedCount++;
                        $this->errors[] = "Line {$lineNumber}: Old Sale Price ({$oldSalePriceParsed}) does not match current price in database ({$currentSalePrice}) for product '{$code}'";
                        continue;
                    }
                }

                // If no changes, skip
                if (!$hasCostPriceChange && !$hasSalePriceChange) {
                    continue;
                }

                // Prepare update data
                $updateData = [];
                $priceChangeReason = 'Bulk price update via Excel import';

                if ($hasCostPriceChange) {
                    $newCostPriceParsed = $this->parseDecimal($newCostPrice);
                    if ($newCostPriceParsed != $product->cost_price) {
                        $updateData['cost_price'] = $newCostPriceParsed;
                    }
                }

                if ($hasSalePriceChange) {
                    $newSalePriceParsed = $this->parseDecimal($newSalePrice);
                    if ($newSalePriceParsed != $product->sale_price) {
                        $updateData['sale_price'] = $newSalePriceParsed;
                    }
                }

                // Only update if there are actual changes
                if (!empty($updateData)) {
                    $updated = $this->productPriceService->updatePrices(
                        $product,
                        $updateData,
                        Auth::id(),
                        $priceChangeReason
                    );

                    if ($updated) {
                        $this->updatedCount++;
                    }
                }
            } catch (\Exception $e) {
                $this->failedCount++;
                $this->errors[] = "Line {$lineNumber}: " . $e->getMessage();
            }
        }
    }

    private function getValue($row, array $keys, $default = null)
    {
        foreach ($keys as $key) {
            if (isset($row[$key])) {
                return $row[$key];
            }
            // Try case-insensitive match
            foreach ($row as $rowKey => $value) {
                if (strtolower(trim(str_replace(' ', '_', $rowKey))) === strtolower(trim(str_replace(' ', '_', $key)))) {
                    return $value;
                }
            }
        }
        return $default;
    }

    private function parseDecimal($value)
    {
        if (empty($value) || $value === '' || $value === null) {
            return 0;
        }
        // Remove any non-numeric characters except decimal point and minus sign
        $value = preg_replace('/[^\d.,-]/', '', (string) $value);
        // Replace comma with dot
        $value = str_replace(',', '.', $value);
        return (float) $value;
    }

    public function getUpdatedCount(): int
    {
        return $this->updatedCount;
    }

    public function getFailedCount(): int
    {
        return $this->failedCount;
    }

    public function getErrors(): array
    {
        return $this->errors;
    }
}
