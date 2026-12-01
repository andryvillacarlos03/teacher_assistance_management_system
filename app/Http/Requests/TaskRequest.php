<?php

namespace App\Http\Requests;

use App\Enums\TaskCategory;
use App\Enums\TaskPriority;
use App\Enums\TaskStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Used for both creating and editing a task.
 */
class TaskRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // single-teacher app; routes sit behind the auth middleware
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'category' => ['required', Rule::enum(TaskCategory::class)],
            'priority' => ['required', Rule::enum(TaskPriority::class)],
            'due_date' => ['required', 'date'],
            'status' => ['nullable', Rule::enum(TaskStatus::class)],
            'subject_id' => ['nullable', 'integer', 'exists:subjects,id'],
            'section_id' => ['nullable', 'integer', 'exists:sections,id'],

            // Only meaningful for checking tasks; dropped from the payload otherwise.
            'total_items' => ['exclude_unless:category,checking', 'required', 'integer', 'min:1', 'max:10000'],
            'checked_items' => ['exclude_unless:category,checking', 'nullable', 'integer', 'min:0', 'lte:total_items'],
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'Enter a task title.',
            'due_date.required' => 'Choose a due date.',
            'total_items.required' => 'Enter how many papers to check.',
            'total_items.min' => 'Enter how many papers to check.',
            'checked_items.lte' => 'Checked cannot be more than the total.',
        ];
    }
}