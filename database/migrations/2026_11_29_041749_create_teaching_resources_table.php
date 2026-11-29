<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('teaching_resources', function (Blueprint $table) {
            $table->id();

            // Optional: a resource can be general (no subject) or tied to one subject.
            // Deleting a subject keeps the file record instead of blocking the delete.
            $table->foreignId('subject_id')
                ->nullable()
                ->constrained('subjects')
                ->nullOnDelete();

            $table->string('title');
            $table->string('category', 50); // e.g. worksheet, presentation, reference, assessment, image
            $table->text('description')->nullable();

            // Path relative to the local storage disk (never a public URL)
            $table->string('file_path');

            // File metadata
            $table->string('original_name');
            $table->string('extension', 20)->nullable();
            $table->string('mime_type', 100)->nullable();
            $table->unsignedBigInteger('file_size')->default(0); // bytes

            $table->timestamps();

            $table->index('category');
            $table->index('title');
            $table->index(['subject_id', 'category'], 'teaching_resources_subject_category_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('teaching_resources');
    }
};