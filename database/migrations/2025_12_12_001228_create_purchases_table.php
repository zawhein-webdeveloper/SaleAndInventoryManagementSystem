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
        Schema::create('purchases', function (Blueprint $table) {
            $table->id();
            $table->foreignId('warehouse_id')->constrained();
            $table->foreignId('supplier_id')->constrained();
            $table->foreignId('user_id')->constrained();

            $table->date('date');
            $table->string('reference_no')->unique();

            $table->string('total_amount', 16);
            $table->string('discount', 16)->default("0");
            $table->string('grand_total', 16);
            $table->string('paid_amount', 16)->default("0");

            $table->unsignedTinyInteger('payment_status')->default(0);
            // 0=pending,1=partial,2=paid

            $table->unsignedTinyInteger('status')->default(1);
            // 1=received,2=pending

            $table->text('note')->nullable();

            // When true (default), expenses are included in product cost_price calculation
            // When false, expenses are recorded but not added to product cost_price
            $table->boolean('include_expenses_in_product_cost')->default(true);

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('purchases');
    }
};
