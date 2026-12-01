<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Category, priority, and status are stored as plain strings (not DB enums)
     * so SQLite stays easy to alter. Enforce allowed values with PHP backed enums
     * and form request validation:
     *
     *   category: lesson_preparation | checking | examination | paperwork | grade_encoding | other
     *   priority: low | medium | high
     *   status:   pending | in_progress | completed
     *
     * "Overdue" is NOT stored. Derive it at query time:
     *   status != 'completed' AND due_date < today
     */
    public function up(): void
    {
        Schema::create('tasks', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('category')->default('other');
            $table->string('priority')->default('medium');
            $table->date('due_date')->nullable();
            $table->string('status')->default('pending');
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            // Indexes for dashboard, overdue view, and checking queue
            $table->index('due_date');
            $table->index('status');
            $table->index('category');
            $table->index(['status', 'due_date']);
            $table->index(['category', 'status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('tasks');
    }
};