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
        Schema::create('sms_settings', function (Blueprint $table) {
            $table->id();
            $table->boolean('is_enabled')->default(false);
            $table->string('default_provider')->default('twilio');
            $table->string('default_country_code')->default('+1');

            // Notification preferences
            $table->boolean('notify_low_stock')->default(true);
            $table->boolean('notify_sales')->default(false);
            $table->boolean('notify_purchases')->default(false);
            $table->boolean('notify_expenses')->default(false);
            $table->boolean('notify_payments')->default(false);

            // Recipient phone numbers (JSON)
            $table->json('admin_phones')->nullable();
            $table->json('manager_phones')->nullable();

            // Low stock threshold
            $table->integer('low_stock_threshold')->default(10);

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('sms_settings');
    }
};
