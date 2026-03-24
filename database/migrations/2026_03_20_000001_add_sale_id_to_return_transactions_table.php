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
        Schema::table('return_transactions', function (Blueprint $table) {
            $table->foreignId('sale_id')->nullable()->after('supplier_id')->constrained('sales')->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('return_transactions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('sale_id');
        });
    }
};
