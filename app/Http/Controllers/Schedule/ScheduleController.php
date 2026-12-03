<?php

namespace App\Http\Controllers\Schedule;

use App\Http\Controllers\Controller;
use App\Http\Requests\Schedule\ScheduleRequest;
use App\Models\AcademicYear;
use App\Models\Schedule;
use App\Models\Section;
use App\Models\Subject;
use App\Services\PreferenceService;
use App\Services\ScheduleService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ScheduleController extends Controller
{
    public function __construct(
        private ScheduleService $schedules,
        private PreferenceService $preferences,
    ) {}

    public function index(Request $request): Response
    {
        $year = $this->resolveAcademicYear($request);

        return Inertia::render('Schedule', [
            'academicYear'  => $year,
            'academicYears' => AcademicYear::orderByDesc('start_date')->get(['id', 'name', 'is_active']),
            'days'          => Schedule::DAYS,
            'schedules'     => $year ? $this->schedules->weekly($year->id) : (object) [],
            'sections'      => $year
                ? Section::with('gradeLevel:id,name')
                    ->where('academic_year_id', $year->id)
                    ->orderBy('name')
                    ->get()
                : [],
            'subjects'      => Subject::orderBy('name')->get(['id', 'grade_level_id', 'name', 'code']),
            'preferences'   => $this->preferences->get($request->user()),
        ]);
    }

    public function store(ScheduleRequest $request): RedirectResponse
    {
        $this->schedules->create($request->validated());

        return back();
    }

    public function update(ScheduleRequest $request, Schedule $schedule): RedirectResponse
    {
        $this->schedules->update($schedule, $request->validated());

        return back();
    }

    /**
     * DELETE /schedule/{schedule}?scope=day|all
     *  day = remove only this row (one day of the week)
     *  all = remove the class on every day it repeats (default)
     */
    public function destroy(Request $request, Schedule $schedule): RedirectResponse
    {
        $data = $request->validate([
            'scope' => ['nullable', Rule::in([ScheduleService::SCOPE_DAY, ScheduleService::SCOPE_ALL])],
        ]);

        $this->schedules->delete($schedule, $data['scope'] ?? ScheduleService::SCOPE_ALL);

        return back();
    }

    private function resolveAcademicYear(Request $request): ?AcademicYear
    {
        if ($request->filled('academic_year_id')) {
            return AcademicYear::find($request->integer('academic_year_id'));
        }

        return AcademicYear::where('is_active', true)->first();
    }
}