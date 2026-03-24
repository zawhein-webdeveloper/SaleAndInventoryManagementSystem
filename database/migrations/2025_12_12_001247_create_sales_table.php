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
        Schema::create('sales', function (Blueprint $table) {
            $table->id();
            $table->foreignId('warehouse_id')->constrained();
            $table->foreignId('customer_id')->constrained();
            $table->foreignId('user_id')->constrained();

            $table->date('date');
            $table->string('reference_no')->unique();

            $table->string('total_amount', 16);
            $table->string('discount', 16)->default("0");
            $table->string('grand_total', 16);
            $table->string('paid_amount', 16)->default("0");

            $table->unsignedTinyInteger('payment_status')->default(0);
            // 0=due,1=partial,2=paid

            $table->unsignedTinyInteger('payment_method')->nullable();
            // 1=Cash,2=KPay,3=Wave,4=Bank

            $table->text('note')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('sales');
    }
};
