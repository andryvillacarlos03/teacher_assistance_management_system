<?php

namespace App\Services;

use App\Models\AcademicYear;
use App\Models\LessonPlan;
use App\Models\Schedule;
use App\Models\Task;
use App\Models\TeachingResource;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class DashboardService
{
    /** Task categories (compared in lower case). Adjust to match your task categories. */
    private const CHECKING_CATEGORIES = ['checking'];
    private const EXAM_CATEGORIES     = ['examination', 'examinations', 'exam'];

    private const LIST_LIMIT = 5;

    public function summary(): array
    {
        $today = Carbon::today();
        $year  = AcademicYear::where('is_active', true)->first();

        $open = fn () => Task::query()->whereRaw('LOWER(status) <> ?', ['completed']);

        $overdue = $open()->whereNotNull('due_date')->whereDate('due_date', '<', $today)->count();
        $openAll = $open()->count();
        $toCheck = $open()->whereIn(DB::raw('LOWER(category)'), self::CHECKING_CATEGORIES)->count();

        $schedule = $this->todaySchedule($year, $today);

        return [
            'stats' => [
                'classesToday' => count($schedule),
                'toCheck'      => $toCheck,
                'pending'      => max($openAll - $overdue, 0),
                'overdue'      => $overdue,
                'materials'    => TeachingResource::count(),
            ],

            'todaySchedule' => $schedule,

            // Soonest due date first, so overdue items come first.
            'tasks' => $open()
                ->orderByRaw('due_date IS NULL')->orderBy('due_date')
                ->limit(6)->get()
                ->map(fn (Task $t) => $this->taskRow($t, $today))->values(),

            'checking' => $open()
                ->whereIn(DB::raw('LOWER(category)'), self::CHECKING_CATEGORIES)
                ->orderByRaw('due_date IS NULL')->orderBy('due_date')
                ->limit(self::LIST_LIMIT)->get()
                ->map(fn (Task $t) => $this->taskRow($t, $today))->values(),

            'exams' => $open()
                ->whereIn(DB::raw('LOWER(category)'), self::EXAM_CATEGORIES)
                ->whereDate('due_date', '>=', $today)
                ->orderBy('due_date')
                ->limit(self::LIST_LIMIT)->get()
                ->map(fn (Task $t) => $this->taskRow($t, $today))->values(),

            'lessonPlans' => LessonPlan::with('subject:id,name')
                ->latest('updated_at')
                ->limit(self::LIST_LIMIT)->get()
                ->map(fn (LessonPlan $l) => [
                    'id'      => $l->id,
                    'topic'   => $l->topic,
                    'subject' => $l->subject?->name ?? '—',
                    'date'    => $this->dateString($l->lesson_date),
                    'status'  => Str::headline((string) $l->status) ?: 'Draft',
                ])->values(),

            'materials' => TeachingResource::with('subject:id,name')
                ->latest()
                ->limit(self::LIST_LIMIT)->get()
                ->map(fn (TeachingResource $m) => [
                    'id'       => $m->id,
                    'title'    => $m->title,
                    'category' => Str::headline((string) $m->category),
                    'subject'  => $m->subject?->name,
                    'type'     => strtoupper(pathinfo((string) $m->file_path, PATHINFO_EXTENSION)) ?: 'FILE',
                    'addedAt'  => $this->dateString($m->created_at),
                ])->values(),
        ];
    }

    /** Today's classes from the active academic year's timetable (ISO weekday: 1 = Monday). */
    private function todaySchedule(?AcademicYear $year, Carbon $today): array
    {
        if (! $year) {
            return [];
        }

        return Schedule::with(['subject:id,name', 'section.gradeLevel'])
            ->where('academic_year_id', $year->id)
            ->where('day_of_week', $today->dayOfWeekIso)
            ->orderBy('start_time')
            ->get()
            ->map(fn (Schedule $s) => [
                'id'      => $s->id,
                'start'   => substr((string) $s->start_time, 0, 5),
                'end'     => substr((string) $s->end_time, 0, 5),
                'subject' => $s->subject?->name ?? '—',
                'section' => $s->section?->full_name ?? '—',
                'room'    => $s->room,
            ])->values()->all();
    }

  private function taskRow(Task $t, Carbon $today): array
{
    $due = $this->dateString($t->due_date);

    return [
        'id'       => $t->id,
        'title'    => $t->title,
        'category' => Str::headline($this->str($t->category)),
        'priority' => Str::headline($this->str($t->priority)),
        'due'      => $due,
        'status'   => $this->statusLabel($this->str($t->status), $due, $today),
    ];
}


   private function statusLabel(string $status, ?string $due, Carbon $today): string
{
    $label = Str::headline($status);   // "in_progress" -> "In Progress"

    if (strcasecmp($label, 'Completed') === 0) {
        return 'Completed';
    }
    if ($due && Carbon::parse($due)->lt($today)) {
        return 'Overdue';
    }

    return $label !== '' ? $label : 'Pending';
}

    private function dateString(mixed $value): ?string
    {
        return $value ? Carbon::parse($value)->toDateString() : null;
    }

    /** Enum (or plain string) -> its string value. */
private function str(mixed $v): string
{
    return $v instanceof \BackedEnum ? (string) $v->value : (string) $v;
}



}