<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('product_price_history', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->onDelete('cascade');
            $table->decimal('old_cost_price', 16, 2)->nullable();
            $table->decimal('new_cost_price', 16, 2)->nullable();
            $table->decimal('old_sale_price', 16, 2)->nullable();
            $table->decimal('new_sale_price', 16, 2)->nullable();
            $table->foreignId('changed_by')->nullable()->constrained('users')->onDelete('set null');
            $table->string('change_reason')->nullable();
            $table->timestamps();

            $table->index('product_id');
            $table->index('created_at');
        });

        // Price history is now managed entirely via ProductPriceService.
        // All price changes go through: ProductController, PurchaseService, ProductPriceUpdateImport.
        // No database trigger is used to avoid duplicate records and ensure proper user attribution.
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('product_price_history');
    }
};
