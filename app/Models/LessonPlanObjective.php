<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class LessonPlanObjective extends Model
{
    use HasFactory;

    public const DOMAIN_COGNITIVE = 'cognitive';
    public const DOMAIN_AFFECTIVE = 'affective';
    public const DOMAIN_PSYCHOMOTOR = 'psychomotor';

    public const DOMAINS = [
        self::DOMAIN_COGNITIVE   => 'Cognitive (Kaalaman)',
        self::DOMAIN_AFFECTIVE   => 'Affective (Pagpapahalaga)',
        self::DOMAIN_PSYCHOMOTOR => 'Psychomotor (Kasanayan)',
    ];

    protected $fillable = [
        'lesson_plan_id',
        'domain',
        'description',
        'mastery_percentage',
        'success_indicator',
        'sort_order',
    ];

    protected $casts = [
        'mastery_percentage' => 'integer',
        'sort_order'         => 'integer',
    ];

    protected $attributes = [
        'domain'             => self::DOMAIN_COGNITIVE,
        'mastery_percentage' => 75,
        'sort_order'         => 0,
    ];

    public function lessonPlan(): BelongsTo
    {
        return $this->belongsTo(LessonPlan::class);
    }

    /** Assessments that measure this objective. */
    public function assessments(): HasMany
    {
        return $this->hasMany(LessonPlanAssessment::class);
    }
}