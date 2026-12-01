<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LessonPlanProcedure extends Model
{
    use HasFactory;

    public const STAGES = [
        'preparation'    => 'Preparation (Paghahanda)',
        'motivation'     => 'Motivation (Panimula)',
        'presentation'   => 'Presentation (Paglalahad)',
        'discussion'     => 'Discussion (Talakayan)',
        'practice'       => 'Guided practice (Paglinang)',
        'application'    => 'Application (Paglalapat)',
        'generalization' => 'Generalization (Paglalahat)',
        'evaluation'     => 'Evaluation (Pagtataya)',
        'assignment'     => 'Assignment (Takdang-Aralin)',
    ];

    protected $fillable = [
        'lesson_plan_id',
        'stage',
        'title',
        'teacher_activity',
        'learner_activity',
        'guide_questions',
        'duration_minutes',
        'sort_order',
    ];

    protected $casts = [
        'duration_minutes' => 'integer',
        'sort_order'       => 'integer',
    ];

    protected $attributes = [
        'sort_order' => 0,
    ];

    public function lessonPlan(): BelongsTo
    {
        return $this->belongsTo(LessonPlan::class);
    }

    public function getStageLabelAttribute(): string
    {
        return self::STAGES[$this->stage] ?? ucfirst(str_replace('_', ' ', (string) $this->stage));
    }
}