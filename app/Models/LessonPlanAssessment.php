<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LessonPlanAssessment extends Model
{
    use HasFactory;

    public const TYPES = [
        'quiz'             => 'Quiz',
        'performance_task' => 'Performance task',
        'participation'    => 'Participation',
        'reflection'       => 'Reflection',
        'seatwork'         => 'Seatwork',
    ];

    protected $fillable = [
        'lesson_plan_id',
        'lesson_plan_objective_id',
        'type',
        'title',
        'instructions',
        'is_group',
        'total_points',
        'items',
        'rubric',
        'sort_order',
    ];

    protected $casts = [
        'is_group'     => 'boolean',
        'total_points' => 'integer',
        'items'        => 'array',
        'rubric'       => 'array',
        'sort_order'   => 'integer',
    ];

    protected $attributes = [
        'is_group'   => false,
        'sort_order' => 0,
    ];

    public function lessonPlan(): BelongsTo
    {
        return $this->belongsTo(LessonPlan::class);
    }

    /** The objective this assessment measures. */
    public function objective(): BelongsTo
    {
        return $this->belongsTo(LessonPlanObjective::class, 'lesson_plan_objective_id');
    }

    public function getTypeLabelAttribute(): string
    {
        return self::TYPES[$this->type] ?? ucfirst(str_replace('_', ' ', (string) $this->type));
    }

    /** Sum of item points when items define their own points, else total_points. */
    public function computedTotalPoints(): int
    {
        if (! empty($this->items)) {
            return (int) collect($this->items)->sum(fn ($item) => $item['points'] ?? 0);
        }

        return (int) ($this->total_points ?? 0);
    }
}