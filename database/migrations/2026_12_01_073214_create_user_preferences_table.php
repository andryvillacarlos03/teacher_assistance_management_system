<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * One row per user. Name and email stay on Breeze's `users` table.
     * Columns mirror the SettingsAndBackup page's `preferences` object.
     */
    public function up(): void
    {
        Schema::create('user_preferences', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->unique()
                ->constrained()
                ->cascadeOnDelete();

            // Teacher details (printed on timetables, lesson plans, reports)
            $table->string('school_name')->nullable();
            $table->string('teacher_title')->default('Teacher I');

            // App behavior
            $table->string('landing', 30)->default('dashboard');   // page opened after login
            $table->string('time_format', 3)->default('12h');      // 12h | 24h

            // Timetable grid range (hour of day, 0-24)
            $table->unsignedTinyInteger('timetable_start')->default(7);
            $table->unsignedTinyInteger('timetable_end')->default(17);

            // Auto-lock after inactivity, in minutes (0 = never)
            $table->unsignedSmallInteger('auto_lock')->default(15);

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_preferences');
    }
};