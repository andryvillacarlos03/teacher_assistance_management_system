<?php

namespace App\Services;

use App\Models\AcademicYear;
use App\Models\Enrollment;
use App\Models\GradeLevel;
use App\Models\Section;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class PromotionService {

    /**
     * Active students of $from who have no place in $to yet, each with a suggested section:
     * the next grade level, same section name. Null means "no suggestion" (the last grade, or no match).
     */
    public function preview(AcademicYear $from, AcademicYear $to): array {

        $levels   = GradeLevel::query()->ordered()->pluck('id')->values();
        $targets  = Section::query()->forYear($to)->get();
        $enrolled = Enrollment::query()->forYear($to)->pluck('student_id')->flip();

        $rows = Enrollment::query()
            ->forYear($from)
            ->where('status', 'active')
            ->with(['student', 'section.gradeLevel'])
            ->get()
            ->reject(fn (Enrollment $e) => $e->student->trashed());

        $already = $rows->filter(fn (Enrollment $e) => $enrolled->has($e->student_id))->count();

        $list = $rows
            ->reject(fn (Enrollment $e) => $enrolled->has($e->student_id))
            ->sortBy([
                fn (Enrollment $a, Enrollment $b) => $a->section->gradeLevel->sort_order <=> $b->section->gradeLevel->sort_order,
                fn (Enrollment $a, Enrollment $b) => strcasecmp($a->section->name, $b->section->name),
                fn (Enrollment $a, Enrollment $b) => strcasecmp($a->student->last_name, $b->student->last_name),
            ])
            ->map(function (Enrollment $e) use ($levels, $targets) {
                $next = $levels->get(($levels->search($e->section->grade_level_id) ?: 0) + 1);

                $match = $next
                    ? $targets->first(fn (Section $s) => $s->grade_level_id === $next
                        && mb_strtolower($s->name) === mb_strtolower($e->section->name))
                    : null;

                return [
                    'studentId'   => $e->student_id,
                    'name'        => $e->student->full_name,
                    'fromSection' => $e->section->full_name,
                    'sectionId'   => $match?->id,
                ];
            })->values();

        return ['rows' => $list, 'alreadyEnrolled' => $already];
    }

    /** @param array<int, array{student_id:int, section_id:?int}> $moves */
    public function enroll(AcademicYear $to, array $moves): array {

        $valid    = Section::query()->forYear($to)->pluck('id')->flip();
        $enrolled = 0;
        $skipped  = 0;

        DB::transaction(function () use ($to, $moves, $valid, &$enrolled, &$skipped) {
            foreach ($moves as $move) {
                if (blank($move['section_id'])) {
                    continue;
                }
                abort_unless($valid->has($move['section_id']), 422, 'A section does not belong to the chosen school year.');

                $row = Enrollment::firstOrCreate(
                    ['student_id' => $move['student_id'], 'academic_year_id' => $to->id],
                    ['section_id' => $move['section_id'], 'status' => 'active'],
                );
                $row->wasRecentlyCreated ? $enrolled++ : $skipped++;
            }
        });

        return compact('enrolled', 'skipped');
    }
}