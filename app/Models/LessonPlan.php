<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\DB;

class LessonPlan extends Model
{
    use HasFactory, SoftDeletes;

    public const STATUS_DRAFT = 'draft';
    public const STATUS_COMPLETED = 'completed';

    public const STATUSES = [
        self::STATUS_DRAFT     => 'Draft',
        self::STATUS_COMPLETED => 'Completed',
    ];

    public const FORMAT_SEMI_DETAILED = 'semi_detailed';
    public const FORMAT_DETAILED = 'detailed';

    public const FORMATS = [
        self::FORMAT_SEMI_DETAILED => 'Semi-detailed',
        self::FORMAT_DETAILED      => 'Detailed',
    ];

    protected $fillable = [
        'academic_year_id',
        'grading_period_id',
        'section_id',
        'subject_id',
        'duplicated_from_id',
        'lesson_date',
        'topic',
        'duration_minutes',
        'format',
        'competencies',
        'competency_code',
        'reference_sources',
        'materials',
        'values_integration',
        // Legacy free-text fields (kept until you move fully to the child tables)
        'objectives',
        'procedures',
        'activities',
        'assessment',
        'assignment',
        'notes',
        'status',
    ];

    protected $casts = [
        'lesson_date'      => 'date:Y-m-d',
        'duration_minutes' => 'integer',
    ];

    protected $attributes = [
        'status' => self::STATUS_DRAFT,
        'format' => self::FORMAT_SEMI_DETAILED,
    ];

    protected $appends = ['status_label'];

    /* ---------- Relationships ---------- */

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    public function gradingPeriod(): BelongsTo
    {
        return $this->belongsTo(GradingPeriod::class);
    }

    public function section(): BelongsTo
    {
        return $this->belongsTo(Section::class);
    }

    public function subject(): BelongsTo
    {
        return $this->belongsTo(Subject::class);
    }

    public function duplicatedFrom(): BelongsTo
    {
        return $this->belongsTo(self::class, 'duplicated_from_id')->withTrashed();
    }

    public function duplicates(): HasMany
    {
        return $this->hasMany(self::class, 'duplicated_from_id');
    }

    /**
     * Named learningObjectives (not objectives) because the legacy text column
     * `objectives` would shadow a relation with the same name.
     */
    public function learningObjectives(): HasMany
    {
        return $this->hasMany(LessonPlanObjective::class)->orderBy('sort_order');
    }

    /** Named procedureStages for the same reason as above (legacy `procedures` column). */
    public function procedureStages(): HasMany
    {
        return $this->hasMany(LessonPlanProcedure::class)->orderBy('sort_order');
    }

    public function assessments(): HasMany
    {
        return $this->hasMany(LessonPlanAssessment::class)->orderBy('sort_order');
    }

    public function resources(): BelongsToMany
    {
        return $this->belongsToMany(TeachingResource::class, 'lesson_plan_resources')
            ->withPivot('usage_note')
            ->withTimestamps();
    }

    /* ---------- Accessors ---------- */

    public function getStatusLabelAttribute(): string
    {
        return self::STATUSES[$this->status] ?? ucfirst((string) $this->status);
    }

    public function getFormatLabelAttribute(): string
    {
        return self::FORMATS[$this->format] ?? ucfirst(str_replace('_', ' ', (string) $this->format));
    }

    /* ---------- Helpers ---------- */

    /**
     * Total minutes planned across all procedure stages.
     * Compare with duration_minutes to spot an overloaded lesson.
     */
    public function plannedMinutes(): int
    {
        return (int) ($this->relationLoaded('procedureStages')
            ? $this->procedureStages->sum('duration_minutes')
            : $this->procedureStages()->sum('duration_minutes'));
    }

    public function isOverTime(): bool
    {
        return $this->duration_minutes !== null
            && $this->plannedMinutes() > $this->duration_minutes;
    }

    /**
     * Duplicate this plan with its objectives, procedure stages, assessments
     * and attached resources. The copy is a draft and links back to the original.
     *
     * @param  array  $overrides  Fillable attributes to change, e.g. ['lesson_date' => '2026-12-08']
     */
    public function duplicate(array $overrides = []): self
    {
        return DB::transaction(function () use ($overrides) {
            $this->loadMissing(['learningObjectives', 'procedureStages', 'assessments', 'resources']);

            // Post-lesson notes and soft-delete state are not carried over.
            $copy = $this->replicate(['notes', 'deleted_at']);
            $copy->fill($overrides);
            $copy->duplicated_from_id = $this->id;
            $copy->status = self::STATUS_DRAFT;
            $copy->save();

            // Objectives (remember old -> new ids so assessments stay aligned)
            $objectiveMap = [];
            foreach ($this->learningObjectives as $objective) {
                $newObjective = $objective->replicate();
                $newObjective->lesson_plan_id = $copy->id;
                $newObjective->save();
                $objectiveMap[$objective->id] = $newObjective->id;
            }

            foreach ($this->procedureStages as $stage) {
                $newStage = $stage->replicate();
                $newStage->lesson_plan_id = $copy->id;
                $newStage->save();
            }

            foreach ($this->assessments as $assessment) {
                $newAssessment = $assessment->replicate();
                $newAssessment->lesson_plan_id = $copy->id;
                $newAssessment->lesson_plan_objective_id =
                    $objectiveMap[$assessment->lesson_plan_objective_id] ?? null;
                $newAssessment->save();
            }

            $copy->resources()->attach(
                $this->resources
                    ->mapWithKeys(fn ($resource) => [
                        $resource->id => ['usage_note' => $resource->pivot->usage_note],
                    ])
                    ->all()
            );

            return $copy;
        });
    }

    /* ---------- Scopes ---------- */

    public function scopeForYear(Builder $query, ?int $academicYearId): Builder
    {
        return $query->when($academicYearId, fn ($q, $id) => $q->where('academic_year_id', $id));
    }

    public function scopeFilter(Builder $query, array $filters): Builder
    {
        return $query
            ->when($filters['section_id'] ?? null, fn ($q, $v) => $q->where('section_id', $v))
            ->when($filters['subject_id'] ?? null, fn ($q, $v) => $q->where('subject_id', $v))
            ->when($filters['grading_period_id'] ?? null, fn ($q, $v) => $q->where('grading_period_id', $v))
            ->when($filters['status'] ?? null, fn ($q, $v) => $q->where('status', $v))
            ->when($filters['search'] ?? null, fn ($q, $v) => $q->where('topic', 'like', "%{$v}%"))
            ->when($filters['from'] ?? null, fn ($q, $v) => $q->whereDate('lesson_date', '>=', $v))
            ->when($filters['to'] ?? null, fn ($q, $v) => $q->whereDate('lesson_date', '<=', $v));
    }
}