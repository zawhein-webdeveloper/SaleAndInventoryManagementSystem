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
        Schema::create('app_settings', function (Blueprint $table) {
            $table->id();
            $table->string('currency', 3)->default('MMK');
            $table->string('currency_symbol', 10)->default('K');
            $table->string('date_format', 20)->default('Y-m-d');
            $table->string('time_format', 2)->default('24');
            $table->string('timezone', 50)->default('Asia/Yangon');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('app_settings');
    }
};
