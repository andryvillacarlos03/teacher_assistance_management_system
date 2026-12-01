<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Optional class link (subject/section) and checking progress counters.
     *
     * IMPORTANT: this must run AFTER the subjects and sections migrations
     * (Phase 2). If you have not run the tasks migrations yet, you can merge
     * these columns into 2026_11_29_000001_create_tasks_table.php instead.
     */
    public function up(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->foreignId('subject_id')->nullable()->after('priority')->constrained()->nullOnDelete();
            $table->foreignId('section_id')->nullable()->after('subject_id')->constrained()->nullOnDelete();

            // Used by "checking" tasks: papers to check / papers already checked.
            $table->unsignedInteger('total_items')->default(0)->after('due_date');
            $table->unsignedInteger('checked_items')->default(0)->after('total_items');
        });
    }

    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->dropConstrainedForeignId('subject_id');
            $table->dropConstrainedForeignId('section_id');
            $table->dropColumn(['total_items', 'checked_items']);
        });
    }
};