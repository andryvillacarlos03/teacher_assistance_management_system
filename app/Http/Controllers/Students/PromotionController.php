<?php

namespace App\Http\Controllers\Students;

use App\Http\Controllers\Controller;
use App\Models\AcademicYear;
use App\Models\Section;
use App\Services\PromotionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PromotionController extends Controller {

    public function __construct(private PromotionService $service) {}

    public function create(Request $request): Response {

        $years = AcademicYear::query()->latestFirst()->get();

        $from = $years->firstWhere('id', $request->integer('from')) ?? $years->firstWhere('is_active', true);
        // Default target: the school year that starts right after the source year.
        $to   = $years->firstWhere('id', $request->integer('to'))
            ?? ($from ? $years->where('start_date', '>', $from->start_date)->sortBy('start_date')->first() : null);

        $ready   = $from && $to && $from->isNot($to);
        $preview = $ready ? $this->service->preview($from, $to) : ['rows' => [], 'alreadyEnrolled' => 0];

        return Inertia::render('StudentsPromotion', [
            'years'          => $years->map(fn (AcademicYear $y) => ['id' => $y->id, 'name' => $y->name, 'active' => $y->is_active])->values(),
            'fromId'         => $from?->id,
            'toId'           => $to?->id,
            'targetSections' => $to
                ? Section::query()->forYear($to)->with('gradeLevel')->ordered()->get()
                    ->map(fn (Section $s) => ['id' => $s->id, 'name' => $s->full_name])->values()
                : [],
            'rows'            => $preview['rows'],
            'alreadyEnrolled' => $preview['alreadyEnrolled'],
        ]);
    }

    public function store(Request $request): RedirectResponse {

        $data = $request->validate([
            'from_year_id'       => ['required', 'integer', Rule::exists('academic_years', 'id')],
            'to_year_id'         => ['required', 'integer', 'different:from_year_id', Rule::exists('academic_years', 'id')],
            'moves'              => ['required', 'array', 'min:1', 'max:500'],
            'moves.*.student_id' => ['required', 'integer', Rule::exists('students', 'id')],
            'moves.*.section_id' => ['nullable', 'integer'],
        ]);

        $to     = AcademicYear::findOrFail($data['to_year_id']);
        $result = $this->service->enroll($to, $data['moves']);

        return to_route('students.index', ['year' => $to->id])->with('success',
            "{$result['enrolled']} student" . ($result['enrolled'] === 1 ? '' : 's') . " enrolled in S.Y. {$to->name}."
            . ($result['skipped'] ? " {$result['skipped']} already had a place." : ''));
    }
}