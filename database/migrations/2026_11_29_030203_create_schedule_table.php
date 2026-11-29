<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {

    public function up(): void {

        Schema::create('schedules', function (Blueprint $table) {
            $table->id();

            $table->foreignId('academic_year_id')
                ->constrained('academic_years')
                ->restrictOnDelete();

            $table->foreignId('section_id')
                ->constrained('sections')
                ->restrictOnDelete();

            $table->foreignId('subject_id')
                ->constrained('subjects')
                ->restrictOnDelete();

            // ISO-8601 day number: 1 = Monday ... 7 = Sunday
            $table->unsignedTinyInteger('day_of_week');

            // Stored as "HH:MM:SS" strings (SQLite has no native TIME type)
            $table->time('start_time');
            $table->time('end_time');

            $table->string('room')->nullable();
            $table->text('notes')->nullable();

            $table->timestamps();

            // Prevent exact duplicate entries (overlap checks are done in the app layer)
            $table->unique(
                ['academic_year_id', 'section_id', 'day_of_week', 'start_time'],
                'schedules_unique_slot'
            );

            // Fast lookups for the weekly timetable and overlap validation
            $table->index(['academic_year_id', 'day_of_week', 'start_time'], 'schedules_timetable_index');
            $table->index(['section_id', 'day_of_week'], 'schedules_section_day_index');
        });
    }

    public function down(): void {
        
        Schema::dropIfExists('schedules');
    }
};