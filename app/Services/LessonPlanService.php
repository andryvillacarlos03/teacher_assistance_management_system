<?php

namespace App\Services;

use App\Models\LessonPlan;
use App\Models\Section;
use App\Models\Subject;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class LessonPlanService
{
    public function paginate(?int $academicYearId, array $filters, int $perPage = 15): LengthAwarePaginator
    {
        return LessonPlan::with(['section.gradeLevel', 'subject'])
            ->withCount('resources')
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
            ->forYear($academicYearId)
            ->whereDate('lesson_date', $date)
            ->orderBy('id')
            ->get();
    }

    public function load(LessonPlan $plan): LessonPlan
    {
        return $plan->load(['academicYear', 'section.gradeLevel', 'subject', 'resources.subject', 'duplicatedFrom']);
    }

    public function create(array $data): LessonPlan
    {
        $resourceIds = $this->extractResourceIds($data);
        $this->validateRelations($data);

        return DB::transaction(function () use ($data, $resourceIds) {
            $plan = LessonPlan::create($data);
            $plan->resources()->sync($resourceIds);

            return $plan;
        });
    }

    public function update(LessonPlan $plan, array $data): LessonPlan
    {
        $resourceIds = $this->extractResourceIds($data);
        $this->validateRelations($data);

        return DB::transaction(function () use ($plan, $data, $resourceIds) {
            $plan->update($data);
            $plan->resources()->sync($resourceIds);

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
        // Pivot rows cascade; the teaching resources themselves are kept.
        $plan->delete();
    }

    /**
     * Copy a prior plan as a new draft, including its linked resources.
     * Defaults to the same weekday one week later.
     */
    public function duplicate(LessonPlan $plan, ?string $lessonDate = null): LessonPlan
    {
        $date = $lessonDate
            ? Carbon::parse($lessonDate)->toDateString()
            : $plan->lesson_date->copy()->addWeek()->toDateString();

        return DB::transaction(function () use ($plan, $date) {
            $copy = $plan->replicate();
            $copy->fill([
                'lesson_date'        => $date,
                'status'             => LessonPlan::STATUS_DRAFT,
                'duplicated_from_id' => $plan->id,
            ]);
            $copy->save();

            $copy->resources()->sync($plan->resources()->pluck('teaching_resources.id')->all());

            return $copy;
        });
    }

    /* ---------- Internals ---------- */

    private function extractResourceIds(array &$data): array
    {
        $ids = collect($data['resource_ids'] ?? [])->map(fn ($id) => (int) $id)->unique()->values()->all();
        unset($data['resource_ids']);

        return $ids;
    }

    /**
     * The section must belong to the chosen academic year, and the subject
     * must belong to the section's grade level.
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
    }
}