<?php

namespace App\Http\Controllers\Students;

use App\Http\Controllers\Controller;
use App\Models\AcademicYear;
use App\Models\Section;
use App\Services\StudentImportService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

class StudentImportController extends Controller {

    public function store(Request $request, StudentImportService $import): RedirectResponse {

        $data = $request->validate([
            'file'             => ['required', 'file', 'mimes:csv,txt', 'max:2048'],
            'academic_year_id' => ['required', 'integer', Rule::exists('academic_years', 'id')->whereNull('deleted_at')],
            'section_id'       => ['required', 'integer',
                                   Rule::exists('sections', 'id')
                                       ->where('academic_year_id', $request->input('academic_year_id'))
                                       ->whereNull('deleted_at')],
        ]);

        $r = $import->import(
            $request->file('file'),
            AcademicYear::findOrFail($data['academic_year_id']),
            Section::findOrFail($data['section_id']),
        );

        $parts = array_filter([
            $r['created']  ? "{$r['created']} added" : null,
            $r['enrolled'] ? "{$r['enrolled']} existing enrolled" : null,
            $r['skipped']  ? "{$r['skipped']} skipped (already enrolled)" : null,
            $r['matched'] ? "{$r['matched']} matched by name (please check)" : null,
        ]);

        return back()->with('success', 'Import finished: ' . implode(', ', $parts) . '.');
    }

    public function template(): StreamedResponse {

        return response()->streamDownload(
            fn () => print("student_number,last_name,first_name,middle_name,suffix\n2026-0001,Dela Cruz,Juan,Santos,Jr.\n"),
            'ptas-student-import-template.csv',
            ['Content-Type' => 'text/csv'],
        );
    }
}