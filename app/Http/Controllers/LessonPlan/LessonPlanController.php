<?php

namespace App\Http\Controllers\LessonPlan;

use App\Http\Controllers\Controller;
use App\Http\Requests\LessonPlan\LessonPlanRequest;
use App\Models\AcademicYear;
use App\Models\GradingPeriod;
use App\Models\LessonPlan;
use App\Models\LessonPlanAssessment;
use App\Models\LessonPlanObjective;
use App\Models\LessonPlanProcedure;
use App\Models\Section;
use App\Models\Subject;
use App\Models\TeachingResource;
use App\Services\LessonPlanService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class LessonPlanController extends Controller
{
    private const FILTERS = ['section_id', 'subject_id', 'grading_period_id', 'status', 'search', 'from', 'to'];

    public function __construct(private LessonPlanService $plans)
    {
    }

    public function index(Request $request): Response|RedirectResponse
    {
        $year = $this->resolveAcademicYear($request);
        $filters = $request->only(self::FILTERS);

        return Inertia::render('LessonPlans/LessonPlan', [
            'academicYear'   => $year,
            'academicYears'  => AcademicYear::orderByDesc('start_date')->get(['id', 'name', 'is_active']),
            'plans'          => $this->plans->paginate($year?->id, $filters),
            'filters'        => (object) $filters,
            'stats'          => [
                'total'  => LessonPlan::forYear($year?->id)->count(),
                'drafts' => LessonPlan::forYear($year?->id)->where('status', LessonPlan::STATUS_DRAFT)->count(),
            ],
            'statuses'       => LessonPlan::STATUSES,
            'sections'       => $year ? $this->sectionsFor($year) : [],
            'gradingPeriods' => $year ? $this->gradingPeriodsFor($year) : [],
            'subjects'       => Subject::orderBy('name')->get(['id', 'grade_level_id', 'name']),
        ]);
    }

    /**
     * Optional prefill (e.g. from the timetable): ?section_id=&subject_id=&lesson_date=
     */
    public function create(Request $request): Response|RedirectResponse
    {
        $year = AcademicYear::where('is_active', true)->first();

        if (! $year) {
            return redirect()->route('lesson-plans.index');
        }

        return Inertia::render('LessonPlans/Form', array_merge($this->formOptions($year), [
            'plan'     => null,
            'defaults' => [
                'section_id'  => $request->input('section_id'),
                'subject_id'  => $request->input('subject_id'),
                'lesson_date' => $request->input('lesson_date', now()->toDateString()),
            ],
        ]));
    }

    public function store(LessonPlanRequest $request): RedirectResponse
    {
        $plan = $this->plans->create($request->validated());

        return redirect()->route('lesson-plans.show', $plan);
    }

    /**
     * Read-only view; also the printable / PDF-export page (window.print()).
     */
    public function show(LessonPlan $lessonPlan): Response
    {
        $plan = $this->plans->load($lessonPlan);

        return Inertia::render('LessonPlans/Show', [
            'plan'                  => $plan,
            'plannedMinutes'        => $plan->plannedMinutes(),
            'domainOptions'         => LessonPlanObjective::DOMAINS,
            'stageOptions'          => LessonPlanProcedure::STAGES,
            'assessmentTypeOptions' => LessonPlanAssessment::TYPES,
            'formatOptions'         => LessonPlan::FORMATS,
        ]);
    }

    public function edit(LessonPlan $lessonPlan): Response
    {
        $this->plans->load($lessonPlan);

        return Inertia::render('LessonPlans/Form', array_merge(
            $this->formOptions($lessonPlan->academicYear),
            [
                'plan'     => $lessonPlan,
                'defaults' => null,
            ],
        ));
    }

    public function update(LessonPlanRequest $request, LessonPlan $lessonPlan): RedirectResponse
    {
        $this->plans->update($lessonPlan, $request->validated());

        return redirect()->route('lesson-plans.show', $lessonPlan);
    }

    /**
     * Archives the plan (soft delete); its parts and attachments are kept.
     */
    public function destroy(LessonPlan $lessonPlan): RedirectResponse
    {
        $this->plans->delete($lessonPlan);

        return redirect()->route('lesson-plans.index');
    }

    /**
     * Copy a prior plan as a new draft, then open it for editing.
     */
    public function duplicate(Request $request, LessonPlan $lessonPlan): RedirectResponse
    {
        $validated = $request->validate([
            'lesson_date' => ['nullable', 'date'],
        ]);

        $copy = $this->plans->duplicate($lessonPlan, $validated['lesson_date'] ?? null);

        return redirect()->route('lesson-plans.edit', $copy);
    }

    public function updateStatus(Request $request, LessonPlan $lessonPlan): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(array_keys(LessonPlan::STATUSES))],
        ]);

        $this->plans->setStatus($lessonPlan, $validated['status']);

        return back();
    }

    /* ---------- Internals ---------- */

    private function formOptions(AcademicYear $year): array
    {
        return [
            'academicYear'          => $year,
            'statuses'              => LessonPlan::STATUSES,
            'formatOptions'         => LessonPlan::FORMATS,
            'domainOptions'         => LessonPlanObjective::DOMAINS,
            'stageOptions'          => LessonPlanProcedure::STAGES,
            'assessmentTypeOptions' => LessonPlanAssessment::TYPES,
            'sections'              => $this->sectionsFor($year),
            'gradingPeriods'        => $this->gradingPeriodsFor($year),
            'subjects'              => Subject::orderBy('name')->get(['id', 'grade_level_id', 'name']),
            'resources'             => TeachingResource::orderBy('title')
                ->get(['id', 'subject_id', 'title', 'category', 'extension']),
        ];
    }

    private function sectionsFor(AcademicYear $year)
    {
        return Section::with('gradeLevel:id,name')
            ->where('academic_year_id', $year->id)
            ->orderBy('name')
            ->get();
    }

    private function gradingPeriodsFor(AcademicYear $year)
    {
        return GradingPeriod::where('academic_year_id', $year->id)
            ->orderBy('start_date')
            ->get(['id', 'academic_year_id', 'name', 'start_date', 'end_date']);
    }

    private function resolveAcademicYear(Request $request): ?AcademicYear
    {
        if ($request->filled('academic_year_id')) {
            return AcademicYear::find($request->integer('academic_year_id'));
        }

        return AcademicYear::where('is_active', true)->first();
    }
}