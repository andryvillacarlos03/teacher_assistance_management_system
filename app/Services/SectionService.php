<?php

namespace App\Services;

use App\Models\AcademicYear;
use App\Models\Section;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\DB;

class SectionService {

    public function all(?string $search = null): Collection {

        return Section::query()
            ->with('gradeLevel')
            ->search($search)
            ->ordered()
            ->get();
    }

    public function create(AcademicYear $year, array $data): Section {
        return $year->sections()->create($data)->refresh();
    }

    public function update(Section $section, array $data): Section {

        $section->update($data);

        return $section->refresh();
    }

    public function delete(Section $section): void {

        if ($blockers = $section->deletionBlockers()) {
            throw ValidationException::withMessages([
                'section' => "{$section->full_name} cannot be removed. " . implode(' ', $blockers),
            ]);
        }

        $section->delete();
    }

    public function copyFromYear(AcademicYear $from, AcademicYear $to): int {

        $existing = $to->sections()->get()
            ->map(fn (Section $s) => $s->grade_level_id . '|' . mb_strtolower($s->name))
            ->flip();

        $copied = 0;

        DB::transaction(function () use ($from, $to, $existing, &$copied) {
            foreach ($from->sections()->get() as $section) {
                if ($existing->has($section->grade_level_id . '|' . mb_strtolower($section->name))) {
                    continue;
                }
                $to->sections()->create(['grade_level_id' => $section->grade_level_id, 'name' => $section->name]);
                $copied++;
            }
        });

        return $copied;
    }
}