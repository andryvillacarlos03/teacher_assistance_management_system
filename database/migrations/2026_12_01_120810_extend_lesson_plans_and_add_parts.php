<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Extends the existing lesson planner tables (does NOT recreate them).
 *
 * Runs after: lesson_plans, teaching_resources, lesson_plan_resources,
 *             grading_periods.
 *
 * Existing text columns on lesson_plans (objectives, procedures, activities,
 * assessment) are kept as a simple free-text fallback. The new child tables
 * hold the structured version; migrate data over and drop the old columns later
 * if you decide to use only the structured form.
 */
return new class extends Migration
{
    public function up(): void
    {
        // ------------------------------------------------------------------
        // 1. Extend lesson_plans
        // ------------------------------------------------------------------
        Schema::table('lesson_plans', function (Blueprint $table) {
            $table->foreignId('grading_period_id')
                ->nullable()
                ->after('academic_year_id')
                ->constrained('grading_periods')
                ->nullOnDelete();

            $table->unsignedSmallInteger('duration_minutes')->nullable()->after('topic');
            $table->string('format', 20)->default('semi_detailed')->after('duration_minutes'); // semi_detailed | detailed

            $table->string('competency_code', 50)->nullable()->after('competencies');

            // "references" is a reserved SQL word, so use reference_sources
            $table->text('reference_sources')->nullable()->after('competency_code');
            $table->text('materials')->nullable()->after('reference_sources');
            $table->text('values_integration')->nullable()->after('materials');
            $table->text('assignment')->nullable()->after('assessment'); // Takdang-Aralin

            // Archive instead of hard delete
            $table->softDeletes();
        });

        // ------------------------------------------------------------------
        // 2. lesson_plan_objectives (ILOs)
        // ------------------------------------------------------------------
        Schema::create('lesson_plan_objectives', function (Blueprint $table) {
            $table->id();

            $table->foreignId('lesson_plan_id')
                ->constrained('lesson_plans')
                ->cascadeOnDelete();

            $table->string('domain', 20)->default('cognitive'); // cognitive | affective | psychomotor
            $table->text('description');

            // Makes "75% accuracy" explicit and measurable
            $table->unsignedTinyInteger('mastery_percentage')->nullable()->default(75);
            $table->string('success_indicator')->nullable(); // e.g. "At least 75% of learners score 4/5 or higher"

            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();

            $table->index(['lesson_plan_id', 'sort_order'], 'lp_objectives_order_index');
        });

        // ------------------------------------------------------------------
        // 3. lesson_plan_procedures (timed lesson stages)
        // ------------------------------------------------------------------
        Schema::create('lesson_plan_procedures', function (Blueprint $table) {
            $table->id();

            $table->foreignId('lesson_plan_id')
                ->constrained('lesson_plans')
                ->cascadeOnDelete();

            // preparation | motivation | presentation | discussion | practice
            // | application | generalization | evaluation | assignment
            $table->string('stage', 30);
            $table->string('title')->nullable(); // e.g. "Hulaan Mo Ako!"

            $table->text('teacher_activity')->nullable();
            $table->text('learner_activity')->nullable();
            $table->text('guide_questions')->nullable();
            $table->unsignedSmallInteger('duration_minutes')->nullable();

            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();

            $table->index(['lesson_plan_id', 'sort_order'], 'lp_procedures_order_index');
        });

        // ------------------------------------------------------------------
        // 4. lesson_plan_assessments (quiz, performance task, participation...)
        // ------------------------------------------------------------------
        Schema::create('lesson_plan_assessments', function (Blueprint $table) {
            $table->id();

            $table->foreignId('lesson_plan_id')
                ->constrained('lesson_plans')
                ->cascadeOnDelete();

            // Ties each assessment to the objective it measures (alignment check)
            $table->foreignId('lesson_plan_objective_id')
                ->nullable()
                ->constrained('lesson_plan_objectives')
                ->nullOnDelete();

            // quiz | performance_task | participation | reflection | seatwork
            $table->string('type', 30);
            $table->string('title')->nullable();
            $table->text('instructions')->nullable();

            $table->boolean('is_group')->default(false);
            $table->unsignedSmallInteger('total_points')->nullable();

            // Per-item questions, e.g. [{"question": "...", "answer": "...", "points": 1}]
            $table->json('items')->nullable();
            // Rubric criteria, e.g. [{"criterion": "Accuracy", "max": 5}]
            $table->json('rubric')->nullable();

            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();

            $table->index(['lesson_plan_id', 'sort_order'], 'lp_assessments_order_index');
        });

        // ------------------------------------------------------------------
        // 5. Extend lesson_plan_resources pivot
        // ------------------------------------------------------------------
        Schema::table('lesson_plan_resources', function (Blueprint $table) {
            $table->string('usage_note')->nullable()->after('teaching_resource_id'); // e.g. "Show during hook"
        });
    }

    public function down(): void
    {
        Schema::table('lesson_plan_resources', function (Blueprint $table) {
            $table->dropColumn('usage_note');
        });

        Schema::dropIfExists('lesson_plan_assessments');
        Schema::dropIfExists('lesson_plan_procedures');
        Schema::dropIfExists('lesson_plan_objectives');

        Schema::table('lesson_plans', function (Blueprint $table) {
            $table->dropConstrainedForeignId('grading_period_id');
            $table->dropSoftDeletes();
            $table->dropColumn([
                'duration_minutes',
                'format',
                'competency_code',
                'reference_sources',
                'materials',
                'values_integration',
                'assignment',
            ]);
        });
    }
};