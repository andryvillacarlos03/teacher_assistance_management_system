<?php

namespace App\Services;

use App\Models\Schedule;
use App\Models\Section;
use App\Models\Subject;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ScheduleService
{
    public const SCOPE_DAY = 'day'; // remove only the selected day's row
    public const SCOPE_ALL = 'all'; // remove the class on every day it repeats

    /**
     * Full week, grouped by day number (1-7).
     */
    public function weekly(int $academicYearId): Collection
    {
        return Schedule::with(['section.gradeLevel', 'subject'])
            ->forYear($academicYearId)
            ->ordered()
            ->get()
            ->groupBy('day_of_week');
    }

    /**
     * Classes for a given ISO day number (defaults to today).
     */
    public function forDay(int $academicYearId, ?int $day = null): Collection
    {
        $day ??= now()->dayOfWeekIso;

        return Schedule::with(['section', 'subject'])
            ->forYear($academicYearId)
            ->onDay($day)
            ->ordered()
            ->get();
    }

    /**
     * Create one row per selected day, all-or-nothing.
     */
    public function create(array $data): void
    {
        [$days, $data] = $this->split($data);

        $this->validateRelations($data);
        $this->assertNoConflicts($data, $days);

        DB::transaction(function () use ($data, $days) {
            foreach ($days as $day) {
                Schedule::create(array_merge($data, ['day_of_week' => $day]));
            }
        });
    }

    /**
     * Update a class together with its sibling rows (same subject, section,
     * times and room on other days). Days that stay selected are updated in
     * place so their IDs survive; unselected days are deleted; newly selected
     * days are created.
     */
    public function update(Schedule $schedule, array $data): void
    {
        [$days, $data] = $this->split($data);

        $this->validateRelations($data);

        // Resolve siblings BEFORE anything is modified.
        $siblingIds = $this->siblingIds($schedule);
        $this->assertNoConflicts($data, $days, $siblingIds);

        DB::transaction(function () use ($siblingIds, $data, $days) {
            // Removal is done in the database by day_of_week. (Eloquent's
            // Collection::except() filters by primary key, not by collection
            // key, which is what caused days to be removed at random.)
            Schedule::whereIn('id', $siblingIds)
                ->whereNotIn('day_of_week', $days)
                ->delete();

            $existing = Schedule::whereIn('id', $siblingIds)
                ->get()
                ->keyBy('day_of_week');

            foreach ($days as $day) {
                if ($existing->has($day)) {
                    $existing->get($day)->update($data);
                } else {
                    Schedule::create(array_merge($data, ['day_of_week' => $day]));
                }
            }
        });
    }

    /**
     * Remove a class.
     *  - SCOPE_DAY: only the given row (one day). Other days are untouched.
     *  - SCOPE_ALL: the given row and all its siblings (every day).
     * The freed time becomes vacant again.
     */
    public function delete(Schedule $schedule, string $scope = self::SCOPE_ALL): void
    {
        if ($scope === self::SCOPE_DAY) {
            $schedule->delete();

            return;
        }

        Schedule::whereIn('id', $this->siblingIds($schedule))->delete();
    }

    public function findConflict(array $data, array $ignoreIds = []): ?Schedule
    {
        return Schedule::with(['section', 'subject'])
            ->forYear($data['academic_year_id'])
            ->onDay($data['day_of_week'])
            ->overlapping($data['start_time'], $data['end_time'])
            ->when($ignoreIds, fn ($q) => $q->whereNotIn('id', $ignoreIds))
            ->first();
    }

    public function siblingIds(Schedule $schedule): array
    {
        return Schedule::query()
            ->where('academic_year_id', $schedule->academic_year_id)
            ->where('section_id', $schedule->section_id)
            ->where('subject_id', $schedule->subject_id)
            ->where('start_time', $schedule->start_time)
            ->where('end_time', $schedule->end_time)
            ->when(
                $schedule->room === null,
                fn ($q) => $q->whereNull('room'),
                fn ($q) => $q->where('room', $schedule->room),
            )
            ->pluck('id')
            ->all();
    }

    private function assertNoConflicts(array $data, array $days, array $ignoreIds = []): void
    {
        $messages = [];

        foreach ($days as $day) {
            $conflict = $this->findConflict(array_merge($data, ['day_of_week' => $day]), $ignoreIds);

            if ($conflict) {
                $messages[] = sprintf(
                    '%s: conflicts with %s (%s), %s-%s.',
                    Schedule::DAYS[$day],
                    $conflict->subject->name,
                    $conflict->section->name,
                    $conflict->start_time_short,
                    $conflict->end_time_short,
                );
            }
        }

        if ($messages) {
            throw ValidationException::withMessages(['start_time' => implode(' ', $messages)]);
        }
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

    /**
     * Separate the days array from the row data and normalize times.
     */
    private function split(array $data): array
    {
        $days = collect($data['days'])
            ->map(fn ($d) => (int) $d)
            ->unique()
            ->sort()
            ->values()
            ->all();

        unset($data['days']);

        foreach (['start_time', 'end_time'] as $key) {
            if (isset($data[$key]) && strlen($data[$key]) === 5) {
                $data[$key] .= ':00';
            }
        }

        return [$days, $data];
    }
}