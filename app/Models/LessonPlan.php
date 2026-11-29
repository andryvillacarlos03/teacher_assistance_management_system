<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class LessonPlan extends Model {
    
    use HasFactory;

    public const STATUS_DRAFT = 'draft';
    public const STATUS_COMPLETED = 'completed';

    public const STATUSES = [
        self::STATUS_DRAFT     => 'Draft',
        self::STATUS_COMPLETED => 'Completed',
    ];

    protected $fillable = [
        'academic_year_id',
        'section_id',
        'subject_id',
        'duplicated_from_id',
        'lesson_date',
        'topic',
        'objectives',
        'competencies',
        'procedures',
        'activities',
        'assessment',
        'notes',
        'status',
    ];

    protected $casts = [
        'lesson_date' => 'date:Y-m-d',
    ];

    protected $attributes = [
        'status' => self::STATUS_DRAFT,
    ];

    protected $appends = ['status_label'];

    /* ---------- Relationships ---------- */

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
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
        return $this->belongsTo(self::class, 'duplicated_from_id');
    }

    public function resources(): BelongsToMany
    {
        return $this->belongsToMany(TeachingResource::class, 'lesson_plan_resources')->withTimestamps();
    }

    /* ---------- Accessors ---------- */

    public function getStatusLabelAttribute(): string
    {
        return self::STATUSES[$this->status] ?? ucfirst((string) $this->status);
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
            ->when($filters['status'] ?? null, fn ($q, $v) => $q->where('status', $v))
            ->when($filters['search'] ?? null, fn ($q, $v) => $q->where('topic', 'like', "%{$v}%"))
            ->when($filters['from'] ?? null, fn ($q, $v) => $q->whereDate('lesson_date', '>=', $v))
            ->when($filters['to'] ?? null, fn ($q, $v) => $q->whereDate('lesson_date', '<=', $v));
    }
}