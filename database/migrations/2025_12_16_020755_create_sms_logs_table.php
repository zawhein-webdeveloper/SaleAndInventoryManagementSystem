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
        Schema::create('sms_logs', function (Blueprint $table) {
            $table->id();
            $table->string('to');
            $table->text('message');
            $table->string('provider')->default('twilio');
            $table->enum('status', ['sent', 'failed', 'pending'])->default('pending');
            $table->string('message_id')->nullable();
            $table->text('error')->nullable();
            $table->string('event_type')->nullable(); // low_stock, sale, purchase, etc.
            $table->unsignedBigInteger('related_id')->nullable(); // ID of related record
            $table->string('related_type')->nullable(); // Model class name
            $table->timestamps();

            $table->index(['status', 'created_at']);
            $table->index(['event_type', 'related_id', 'related_type']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('sms_logs');
    }
};
