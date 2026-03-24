<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CustomerResource extends JsonResource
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
            'address' => $this->address,
            'balance' => (float) $this->balance,
            'sales_count' => $this->when(isset($this->sales_count), $this->sales_count),
            'sales' => SaleResource::collection($this->whenLoaded('sales')),
            'return_transactions' => ReturnTransactionResource::collection($this->whenLoaded('returnTransactions')),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}

