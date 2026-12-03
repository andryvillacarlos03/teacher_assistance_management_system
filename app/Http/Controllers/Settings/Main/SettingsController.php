<?php

namespace App\Http\Controllers\Settings\Main;

use App\Http\Controllers\Controller;
use App\Models\AcademicYear;
use App\Models\GradeLevel;
use App\Models\GradingPeriod;
use App\Models\Section;
use App\Models\Subject;
use App\Services\AcademicYearService;
use App\Services\BackupService;
use App\Services\GradeLevelService;
use App\Services\PreferenceService;
use App\Services\SectionService;
use App\Services\SubjectService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SettingsController extends Controller
{
    public function __construct(
        private AcademicYearService $academicYears,
        private GradeLevelService $gradeLevels,
        private SectionService $sections,
        private SubjectService $subjects,
        private BackupService $backups,
        private PreferenceService $preferences,
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('SettingsAndBackup', [
           'profile' => [
                'name' => $user->name,
                'email' => $user->email,
                'recovery_email' => $user->recovery_email,
            ],
            'preferences' => $this->preferences->get($user),

            'academicYears' => $this->academicYears->all()->map(fn (AcademicYear $y) => [
                'id'       => $y->id,
                'slug'     => $y->slug,
                'name'     => $y->name,
                'start'    => $y->start_date->toDateString(),
                'end'      => $y->end_date->toDateString(),
                'active'   => $y->is_active,
                'ongoing'  => $y->is_ongoing,
                'blockers' => $y->deletionBlockers(),
            ])->values(),

            'gradingPeriods' => (object) $this->academicYears->all()
                ->mapWithKeys(fn (AcademicYear $y) => [
                    $y->id => $y->gradingPeriods->map(fn (GradingPeriod $p) => [
                        'id'       => $p->id,
                        'slug'     => $p->slug,
                        'name'     => $p->name,
                        'sequence' => $p->sequence,
                        'start'    => $p->start_date->toDateString(),
                        'end'      => $p->end_date->toDateString(),
                        'status'   => $p->status,
                    ])->values(),
                ])->all(),

            'gradeLevels' => $this->gradeLevels->all()->map(fn (GradeLevel $l) => [
                'id'         => $l->id,
                'slug'       => $l->slug,
                'name'       => $l->name,
                'sort_order' => $l->sort_order,
            ])->values(),

            'sections' => $this->sections->all()->map(fn (Section $s) => [
                'id'        => $s->id,
                'slug'      => $s->slug,
                'name'      => $s->name,
                'full_name' => $s->full_name,
                'year'      => $s->academic_year_id,
                'level'     => $s->grade_level_id,
            ])->values(),

            'subjects' => $this->subjects->all()->map(fn (Subject $s) => [
                'id'           => $s->id,
                'slug'         => $s->slug,
                'name'         => $s->name,
                'code'         => $s->code,
                'display_name' => $s->display_name,
                'level'        => $s->grade_level_id,
            ])->values(),

            'backups'        => $this->backups->all(),
            'storageUsage'   => $this->backups->storageUsage(),
            'backupSettings' => $this->backups->autoSettings() + ['folder' => $this->backups->folder()],
        ]);
    }
}