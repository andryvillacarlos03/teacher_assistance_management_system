<?php

namespace App\Http\Controllers\Settings\AcademicYearSetup;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\SectionRequest;
use App\Models\AcademicYear;
use App\Models\Section;
use App\Services\SectionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SectionController extends Controller {

    public function __construct(private SectionService $service) {}

    public function store(SectionRequest $request, AcademicYear $academicYear): RedirectResponse {

        $this->service->create($academicYear, $request->validated());

        return back()->with('success', 'Section added.');
    }

    public function update(SectionRequest $request, AcademicYear $academicYear, Section $section): RedirectResponse {

        $this->service->update($section, $request->validated());

        return back()->with('success', 'Section updated.');
    }

    public function destroy(AcademicYear $academicYear, Section $section): RedirectResponse {

        $this->service->delete($section);

        return back()->with('success', 'Section removed.');
    }

    public function copy(Request $request, AcademicYear $academicYear): RedirectResponse {

        $data = $request->validate([
            'from_year_id' => ['required', 'integer', Rule::notIn([$academicYear->id]),
                            Rule::exists('academic_years', 'id')->whereNull('deleted_at')],
        ]);

        $count = $this->service->copyFromYear(AcademicYear::findOrFail($data['from_year_id']), $academicYear);

        return back()->with('success', $count
            ? "Copied {$count} section" . ($count === 1 ? '' : 's') . '.'
            : 'Nothing to copy. Every section already exists.');
    }
}