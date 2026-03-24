<?php

namespace App\Services;

use App\Models\Product;
use App\Models\ProductPriceHistory;

/**
 * ProductPriceService: Single source of truth for product price updates.
 *
 * All changes to product cost_price or sale_price should go through this service
 * to ensure Product table and ProductPriceHistory are always in sync.
 */
class ProductPriceService
{
    /**
     * Update product prices and record history.
     *
     * @param Product $product The product to update
     * @param array $prices Associative array with 'cost_price' and/or 'sale_price' keys
     * @param int|null $userId The user making the change
     * @param string|null $reason The reason for the price change
     * @return bool True if prices were changed, false if no change was needed
     */
    public function updatePrices(Product $product, array $prices, ?int $userId = null, ?string $reason = null): bool
    {
        $oldCostPrice = (float) ($product->cost_price ?? 0);
        $oldSalePrice = (float) ($product->sale_price ?? 0);

        $newCostPrice = isset($prices['cost_price']) ? (float) $prices['cost_price'] : $oldCostPrice;
        $newSalePrice = isset($prices['sale_price']) ? (float) $prices['sale_price'] : $oldSalePrice;

        $costPriceChanged = abs($newCostPrice - $oldCostPrice) > 0.0001;
        $salePriceChanged = abs($newSalePrice - $oldSalePrice) > 0.0001;

        if (!$costPriceChanged && !$salePriceChanged) {
            return false;
        }

        $updateData = [];
        if ($costPriceChanged) {
            $updateData['cost_price'] = round($newCostPrice, 2);
        }
        if ($salePriceChanged) {
            $updateData['sale_price'] = round($newSalePrice, 2);
        }

        $product->update($updateData);

        ProductPriceHistory::create([
            'product_id' => $product->id,
            'old_cost_price' => $oldCostPrice,
            'new_cost_price' => $newCostPrice,
            'old_sale_price' => $oldSalePrice,
            'new_sale_price' => $newSalePrice,
            'changed_by' => $userId,
            'change_reason' => $reason,
        ]);

        return true;
    }

    /**
     * Set initial prices for a newly created product.
     *
     * @param Product $product The newly created product
     * @param int|null $userId The user creating the product
     * @param string|null $reason The reason (defaults to 'Initial price set on product creation')
     */
    public function setInitialPrices(Product $product, ?int $userId = null, ?string $reason = null): void
    {
        ProductPriceHistory::create([
            'product_id' => $product->id,
            'old_cost_price' => null,
            'new_cost_price' => $product->cost_price,
            'old_sale_price' => null,
            'new_sale_price' => $product->sale_price,
            'changed_by' => $userId,
            'change_reason' => $reason ?? 'Initial price set on product creation',
        ]);
    }

    /**
     * Update only the cost price (e.g. from a purchase).
     *
     * @param Product $product The product to update
     * @param float $newCostPrice The new cost price
     * @param int|null $userId The user making the change
     * @param string|null $reason The reason for the price change
     * @return bool True if price was changed, false if no change was needed
     */
    public function updateCostPrice(Product $product, float $newCostPrice, ?int $userId = null, ?string $reason = null): bool
    {
        return $this->updatePrices($product, ['cost_price' => $newCostPrice], $userId, $reason);
    }

    /**
     * Update only the sale price.
     *
     * @param Product $product The product to update
     * @param float $newSalePrice The new sale price
     * @param int|null $userId The user making the change
     * @param string|null $reason The reason for the price change
     * @return bool True if price was changed, false if no change was needed
     */
    public function updateSalePrice(Product $product, float $newSalePrice, ?int $userId = null, ?string $reason = null): bool
    {
        return $this->updatePrices($product, ['sale_price' => $newSalePrice], $userId, $reason);
    }
}
