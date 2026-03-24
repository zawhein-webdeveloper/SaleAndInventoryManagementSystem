<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'code' => $this->code,
            'category' => new CategoryResource($this->whenLoaded('category')),
            'category_id' => $this->category_id,
            'brand' => new BrandResource($this->whenLoaded('brand')),
            'brand_id' => $this->brand_id,
            'unit' => new UnitResource($this->whenLoaded('unit')),
            'unit_id' => $this->unit_id,
            'cost_price' => (float) $this->cost_price,
            'sale_price' => (float) $this->sale_price,
            'alert_quantity' => $this->alert_quantity,
            'image' => $this->image ? asset('storage/' . $this->image) : null,
            'description' => $this->description,
            'warehouses' => $this->whenLoaded('warehouses', function () {
                return $this->warehouses->map(function ($warehouse) {
                    return [
                        'id' => $warehouse->id,
                        'name' => $warehouse->name,
                        'phone' => $warehouse->phone,
                        'address' => $warehouse->address,
                        'quantity' => $warehouse->pivot->quantity ?? 0,
                        'pivot' => [
                            'quantity' => $warehouse->pivot->quantity ?? 0,
                            'discount_amount' => (float) ($warehouse->pivot->discount_amount ?? 0),
                            'discount_percent' => (float) ($warehouse->pivot->discount_percent ?? 0),
                        ],
                    ];
                });
            }),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}

