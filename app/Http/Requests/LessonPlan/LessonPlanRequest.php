<?php

namespace App\Http\Requests\LessonPlan;

use App\Models\LessonPlan;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class LessonPlanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'academic_year_id' => ['required', 'integer', 'exists:academic_years,id'],
            'section_id'       => ['required', 'integer', 'exists:sections,id'],
            'subject_id'       => ['required', 'integer', 'exists:subjects,id'],
            'lesson_date'      => ['required', 'date'],
            'topic'            => ['required', 'string', 'max:255'],
            'objectives'       => ['required_if:status,completed', 'nullable', 'string', 'max:10000'],
            'competencies'     => ['nullable', 'string', 'max:10000'],
            'procedures'       => ['required_if:status,completed', 'nullable', 'string', 'max:20000'],
            'activities'       => ['nullable', 'string', 'max:10000'],
            'assessment'       => ['nullable', 'string', 'max:10000'],
            'notes'            => ['nullable', 'string', 'max:5000'],
            'status'           => ['required', Rule::in(array_keys(LessonPlan::STATUSES))],
            'resource_ids'     => ['nullable', 'array'],
            'resource_ids.*'   => ['integer', 'distinct', 'exists:teaching_resources,id'],
        ];
    }

    public function messages(): array
    {
        return [
            'objectives.required_if' => 'Add objectives before marking as completed.',
            'procedures.required_if' => 'Add procedures before marking as completed.',
        ];
    }

    public function attributes(): array
    {
        return [
            'academic_year_id' => 'academic year',
            'section_id'       => 'section',
            'subject_id'       => 'subject',
            'lesson_date'      => 'lesson date',
            'resource_ids.*'   => 'material',
        ];
    }
}