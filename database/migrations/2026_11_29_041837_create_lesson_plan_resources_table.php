<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lesson_plan_resources', function (Blueprint $table) {
            $table->id();

            // Deleting a plan or a resource only removes the link, never the other record.
            $table->foreignId('lesson_plan_id')
                ->constrained('lesson_plans')
                ->cascadeOnDelete();

            $table->foreignId('teaching_resource_id')
                ->constrained('teaching_resources')
                ->cascadeOnDelete();

            $table->timestamps();

            // A resource can be attached to a plan only once
            $table->unique(['lesson_plan_id', 'teaching_resource_id'], 'lesson_plan_resource_unique');
            $table->index('teaching_resource_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lesson_plan_resources');
    }
};