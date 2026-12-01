<?php

namespace App\Services;

use App\Models\GradingPeriod;
use App\Models\LessonPlan;
use App\Models\Section;
use App\Models\Subject;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class LessonPlanService
{
    /** Request keys that map to child tables. */
    private const STRUCTURE_KEYS = ['learning_objectives', 'procedure_stages', 'assessments'];

    public function paginate(?int $academicYearId, array $filters, int $perPage = 15): LengthAwarePaginator
    {
        return LessonPlan::with(['section.gradeLevel', 'subject', 'gradingPeriod:id,name'])
            ->withCount('resources')
            ->withSum('procedureStages', 'duration_minutes') // procedure_stages_sum_duration_minutes
            ->forYear($academicYearId)
            ->filter($filters)
            ->orderByDesc('lesson_date')
            ->orderByDesc('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * Plans for one date (for the dashboard and "today's classes").
     */
    public function forDate(int $academicYearId, string $date): Collection
    {
        return LessonPlan::with(['section', 'subject'])
            ->withCount('resources')
            ->withSum('procedureStages', 'duration_minutes')
            ->forYear($academicYearId)
            ->whereDate('lesson_date', $date)
            ->orderBy('id')
            ->get();
    }

    public function load(LessonPlan $plan): LessonPlan
    {
        return $plan->load([
            'academicYear',
            'gradingPeriod',
            'section.gradeLevel',
            'subject',
            'learningObjectives',
            'procedureStages',
            'assessments.objective',
            'resources.subject',
            'duplicatedFrom',
        ]);
    }

    public function create(array $data): LessonPlan
    {
        $resources = $this->extractResources($data);
        $structure = $this->extractStructure($data);
        $this->validateRelations($data);

        return DB::transaction(function () use ($data, $resources, $structure) {
            $plan = LessonPlan::create($data);

            if ($resources !== null) {
                $plan->resources()->sync($resources);
            }

            $this->syncStructure($plan, $structure);

            return $plan;
        });
    }

    public function update(LessonPlan $plan, array $data): LessonPlan
    {
        $resources = $this->extractResources($data);
        $structure = $this->extractStructure($data);
        $this->validateRelations($data);

        return DB::transaction(function () use ($plan, $data, $resources, $structure) {
            $plan->update($data);

            if ($resources !== null) {
                $plan->resources()->sync($resources);
            }

            $this->syncStructure($plan, $structure);

            return $plan->refresh();
        });
    }

    public function setStatus(LessonPlan $plan, string $status): LessonPlan
    {
        $plan->update(['status' => $status]);

        return $plan;
    }

    public function delete(LessonPlan $plan): void
    {
        // Soft delete (archive): the plan, its parts, and its pivot rows are kept,
        // and the teaching resources themselves are never touched.
        $plan->delete();
    }

    /**
     * Copy a prior plan as a new draft, including objectives, procedure stages,
     * assessments, and linked resources. Defaults to the same weekday one week later.
     */
    public function duplicate(LessonPlan $plan, ?string $lessonDate = null): LessonPlan
    {
        $date = $lessonDate
            ? Carbon::parse($lessonDate)->toDateString()
            : $plan->lesson_date->copy()->addWeek()->toDateString();

        return $plan->duplicate(['lesson_date' => $date]);
    }

    /* ---------- Internals: payload extraction ---------- */

    /**
     * Accepts either `resources: [{id, usage_note}]` or the legacy `resource_ids: [1, 2]`.
     * Returns null when neither key was sent, so an unrelated update never detaches resources.
     */
    private function extractResources(array &$data): ?array
    {
        $sent = array_key_exists('resources', $data) || array_key_exists('resource_ids', $data);
        $sync = [];

        foreach ($data['resources'] ?? [] as $row) {
            $sync[(int) $row['id']] = ['usage_note' => $row['usage_note'] ?? null];
        }

        foreach ($data['resource_ids'] ?? [] as $id) {
            // Empty attributes leave an existing usage_note untouched.
            $sync[(int) $id] ??= [];
        }

        unset($data['resources'], $data['resource_ids']);

        return $sent ? $sync : null;
    }

    /**
     * Pulls the child-table payloads out of $data. Only keys that were actually
     * sent are returned, so a partial update never wipes a section.
     */
    private function extractStructure(array &$data): array
    {
        $structure = [];

        foreach (self::STRUCTURE_KEYS as $key) {
            if (array_key_exists($key, $data)) {
                $structure[$key] = $data[$key] ?? [];
            }
            unset($data[$key]);
        }

        return $structure;
    }

    /* ---------- Internals: child sync ---------- */

    private function syncStructure(LessonPlan $plan, array $structure): void
    {
        $objectiveIds = null;

        if (array_key_exists('learning_objectives', $structure)) {
            $objectiveIds = $this->syncChildren($plan->learningObjectives(), $structure['learning_objectives']);
        }

        if (array_key_exists('procedure_stages', $structure)) {
            $this->syncChildren($plan->procedureStages(), $structure['procedure_stages']);
        }

        if (array_key_exists('assessments', $structure)) {
            // objective_index points into the submitted objectives, so an assessment
            // can only ever reference an objective of this same plan.
            $objectiveIds ??= $plan->learningObjectives()->pluck('id')->all();

            $rows = array_map(
                fn (array $row) => $this->prepareAssessment($row, $objectiveIds),
                array_values($structure['assessments'])
            );

            $this->syncChildren($plan->assessments(), $rows);
        }
    }

    /**
     * Create / update / delete child rows to match the submitted list.
     * Rows with an `id` that belongs to this plan are updated; rows without are
     * created; existing rows that were not submitted are deleted.
     *
     * @return int[] Row ids in submitted order.
     */
    private function syncChildren(HasMany $relation, array $rows): array
    {
        $existing = $relation->get()->keyBy('id');
        $ids = [];

        foreach (array_values($rows) as $position => $row) {
            $id = isset($row['id']) ? (int) $row['id'] : null;
            unset($row['id']);
            $row['sort_order'] = $position;

            if ($id !== null && $existing->has($id)) {
                $existing[$id]->update($row);
                $ids[] = $id;
            } else {
                $ids[] = $relation->create($row)->id;
            }
        }

        $existing->except($ids)->each->delete();

        return $ids;
    }

    private function prepareAssessment(array $row, array $objectiveIds): array
    {
        $index = $row['objective_index'] ?? null;
        unset($row['objective_index']);
        $row['lesson_plan_objective_id'] = $index !== null ? ($objectiveIds[(int) $index] ?? null) : null;

        $items = $row['items'] ?? [];
        if (! empty($items)) {
            // Per-item points are the source of truth, so the total can never disagree.
            $row['total_points'] = (int) collect($items)->sum(fn ($item) => $item['points'] ?? 0);
            $row['items'] = array_values($items);
        } else {
            $row['items'] = null;
        }

        $row['rubric'] = empty($row['rubric']) ? null : array_values($row['rubric']);

        return $row;
    }

    /* ---------- Internals: validation ---------- */

    /**
     * The section must belong to the chosen academic year, the subject must belong
     * to the section's grade level, and the grading period (if any) must belong
     * to the chosen academic year.
     */
    private function validateRelations(array $data): void
    {
        $section = Section::findOrFail($data['section_id']);
        $subject = Subject::findOrFail($data['subject_id']);

        if ((int) $section->academic_year_id !== (int) $data['academic_year_id']) {
            throw ValidationException::withMessages([
                'section_id' => 'The selected section does not belong to this academic year.',
            ]);
        }

        if ((int) $subject->grade_level_id !== (int) $section->grade_level_id) {
            throw ValidationException::withMessages([
                'subject_id' => 'The selected subject does not belong to this section\'s grade level.',
            ]);
        }

        if (! empty($data['grading_period_id'])) {
            $period = GradingPeriod::findOrFail($data['grading_period_id']);

            if ((int) $period->academic_year_id !== (int) $data['academic_year_id']) {
                throw ValidationException::withMessages([
                    'grading_period_id' => 'The selected grading period does not belong to this academic year.',
                ]);
            }
        }
    }
}