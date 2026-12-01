<?php

namespace App\Http\Requests\LessonPlan;

use App\Models\LessonPlan;
use App\Models\LessonPlanAssessment;
use App\Models\LessonPlanObjective;
use App\Models\LessonPlanProcedure;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class LessonPlanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // single-teacher local app
    }

    public function rules(): array
    {
        return [
            // Header
            'academic_year_id'  => ['required', 'integer', 'exists:academic_years,id'],
            'grading_period_id' => ['nullable', 'integer', 'exists:grading_periods,id'],
            'section_id'        => ['required', 'integer', 'exists:sections,id'],
            'subject_id'        => ['required', 'integer', 'exists:subjects,id'],
            'lesson_date'       => ['required', 'date'],
            'topic'             => ['required', 'string', 'max:255'],
            'duration_minutes'  => ['nullable', 'integer', 'min:1', 'max:480'],
            'format'            => ['required', Rule::in(array_keys(LessonPlan::FORMATS))],
            'status'            => ['required', Rule::in(array_keys(LessonPlan::STATUSES))],

            // Curriculum / subject matter
            'competency_code'    => ['nullable', 'string', 'max:50'],
            'competencies'       => ['nullable', 'string'],
            'reference_sources'  => ['nullable', 'string'],
            'materials'          => ['nullable', 'string'],
            'values_integration' => ['nullable', 'string'],

            // Legacy free-text fields (still accepted until you drop them)
            'objectives' => ['nullable', 'string'],
            'procedures' => ['nullable', 'string'],
            'activities' => ['nullable', 'string'],
            'assessment' => ['nullable', 'string'],

            'assignment' => ['nullable', 'string'],
            'notes'      => ['nullable', 'string'],

            // Resources: new shape, or the legacy list of ids
            'resource_ids'          => ['nullable', 'array'],
            'resource_ids.*'        => ['integer', 'exists:teaching_resources,id'],
            'resources'             => ['nullable', 'array'],
            'resources.*.id'        => ['required', 'integer', 'exists:teaching_resources,id'],
            'resources.*.usage_note' => ['nullable', 'string', 'max:255'],

            // Learning objectives
            'learning_objectives'                      => ['sometimes', 'array', 'max:10'],
            'learning_objectives.*.id'                 => ['nullable', 'integer'],
            'learning_objectives.*.domain'             => ['required', Rule::in(array_keys(LessonPlanObjective::DOMAINS))],
            'learning_objectives.*.description'        => ['required', 'string'],
            'learning_objectives.*.mastery_percentage' => ['nullable', 'integer', 'between:0,100'],
            'learning_objectives.*.success_indicator'  => ['nullable', 'string', 'max:255'],

            // Procedure stages
            'procedure_stages'                    => ['sometimes', 'array', 'max:20'],
            'procedure_stages.*.id'               => ['nullable', 'integer'],
            'procedure_stages.*.stage'            => ['required', Rule::in(array_keys(LessonPlanProcedure::STAGES))],
            'procedure_stages.*.title'            => ['nullable', 'string', 'max:255'],
            'procedure_stages.*.teacher_activity' => ['nullable', 'string'],
            'procedure_stages.*.learner_activity' => ['nullable', 'string'],
            'procedure_stages.*.guide_questions'  => ['nullable', 'string'],
            'procedure_stages.*.duration_minutes' => ['nullable', 'integer', 'min:1', 'max:480'],

            // Assessments
            'assessments'                    => ['sometimes', 'array', 'max:10'],
            'assessments.*.id'               => ['nullable', 'integer'],
            'assessments.*.type'             => ['required', Rule::in(array_keys(LessonPlanAssessment::TYPES))],
            'assessments.*.title'            => ['nullable', 'string', 'max:255'],
            'assessments.*.instructions'     => ['nullable', 'string'],
            'assessments.*.is_group'         => ['boolean'],
            'assessments.*.total_points'     => ['nullable', 'integer', 'min:0'],
            // Position (0-based) of the objective in learning_objectives that this measures
            'assessments.*.objective_index'  => ['nullable', 'integer', 'min:0'],
            'assessments.*.items'            => ['nullable', 'array', 'max:100'],
            'assessments.*.items.*.question' => ['required', 'string'],
            'assessments.*.items.*.answer'   => ['nullable', 'string'],
            'assessments.*.items.*.points'   => ['nullable', 'integer', 'min:0'],
            'assessments.*.rubric'           => ['nullable', 'array', 'max:20'],
            'assessments.*.rubric.*.criterion' => ['required', 'string', 'max:255'],
            'assessments.*.rubric.*.max'     => ['required', 'integer', 'min:1'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            // Only check when objectives were sent together with assessments.
            if (! $this->has('learning_objectives')) {
                return;
            }

            $objectiveCount = count($this->input('learning_objectives', []));

            foreach ($this->input('assessments', []) as $i => $assessment) {
                $index = $assessment['objective_index'] ?? null;

                if ($index !== null && (int) $index >= $objectiveCount) {
                    $validator->errors()->add(
                        "assessments.$i.objective_index",
                        'Select an objective that belongs to this lesson plan.'
                    );
                }
            }
        });
    }
}