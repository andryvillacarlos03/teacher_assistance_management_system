<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lesson_plans', function (Blueprint $table) {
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

            // Set when a plan is created through "Duplicate prior plan".
            // If the original is deleted, the copy simply loses the link.
            $table->foreignId('duplicated_from_id')
                ->nullable()
                ->constrained('lesson_plans')
                ->nullOnDelete();

            $table->date('lesson_date');
            $table->string('topic');

            $table->text('objectives')->nullable();
            $table->text('competencies')->nullable();
            $table->text('procedures')->nullable();
            $table->text('activities')->nullable();
            $table->text('assessment')->nullable();
            $table->text('notes')->nullable();

            // draft | completed
            $table->string('status', 20)->default('draft');

            $table->timestamps();

            $table->index(['academic_year_id', 'lesson_date'], 'lesson_plans_year_date_index');
            $table->index(['section_id', 'subject_id', 'lesson_date'], 'lesson_plans_class_date_index');
            $table->index('status');
            $table->index('topic');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lesson_plans');
    }
};