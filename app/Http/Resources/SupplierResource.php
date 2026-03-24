<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SupplierResource extends JsonResource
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
            'phone' => $this->phone,
            'company_name' => $this->company_name,
            'address' => $this->address,
            'purchases_count' => $this->when(isset($this->purchases_count), $this->purchases_count),
            'purchases' => PurchaseResource::collection($this->whenLoaded('purchases')),
            'return_transactions' => ReturnTransactionResource::collection($this->whenLoaded('returnTransactions')),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}

