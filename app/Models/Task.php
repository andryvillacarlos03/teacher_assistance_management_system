<?php

namespace App\Models;

use App\Enums\TaskCategory;
use App\Enums\TaskPriority;
use App\Enums\TaskStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Task extends Model
{
    use HasFactory;

    /** Days ahead that count as "due soon" on the dashboard. */
    public const DUE_SOON_DAYS = 3;

    protected $fillable = [
        'title',
        'description',
        'category',
        'priority',
        'subject_id',
        'section_id',
        'due_date',
        'total_items',
        'checked_items',
        'status',
        'completed_at',
    ];

    protected $casts = [
        'category' => TaskCategory::class,
        'priority' => TaskPriority::class,
        'status' => TaskStatus::class,
        // Serialize as plain YYYY-MM-DD so the React page can compare dates as strings.
        'due_date' => 'date:Y-m-d',
        'total_items' => 'integer',
        'checked_items' => 'integer',
        'subject_id' => 'integer',
        'section_id' => 'integer',
        'completed_at' => 'datetime',
    ];

    protected $appends = ['is_overdue', 'display_status'];

    /* ---------------------------------------------------------------
     | Relationships
     |--------------------------------------------------------------- */

    public function updates(): HasMany
    {
        return $this->hasMany(TaskUpdate::class)->latest('created_at')->latest('id');
    }

    /* ---------------------------------------------------------------
     | Accessors
     |--------------------------------------------------------------- */

    /** Overdue is derived, never stored. */
    protected function isOverdue(): Attribute
    {
        return Attribute::get(fn () => $this->status !== TaskStatus::Completed
            && $this->due_date !== null
            && $this->due_date->lt(today()));
    }

    /** UI label: Pending, In Progress, Completed, or Overdue. */
    protected function displayStatus(): Attribute
    {
        return Attribute::get(fn () => $this->is_overdue ? 'Overdue' : $this->status->label());
    }

    /* ---------------------------------------------------------------
     | Scopes
     |--------------------------------------------------------------- */

    /** Anything not completed. */
    public function scopeOpen(Builder $query): Builder
    {
        return $query->where('status', '!=', TaskStatus::Completed->value);
    }

    public function scopeOverdue(Builder $query): Builder
    {
        return $query->open()
            ->whereNotNull('due_date')
            ->whereDate('due_date', '<', today());
    }

    public function scopeDueSoon(Builder $query, int $days = self::DUE_SOON_DAYS): Builder
    {
        return $query->open()
            ->whereNotNull('due_date')
            ->whereBetween('due_date', [today()->toDateString(), today()->addDays($days)->toDateString()]);
    }

    public function scopeChecking(Builder $query): Builder
    {
        return $query->where('category', TaskCategory::Checking->value);
    }

    public function scopeSearch(Builder $query, ?string $term): Builder
    {
        if (blank($term)) {
            return $query;
        }

        return $query->where(function (Builder $q) use ($term) {
            $q->where('title', 'like', "%{$term}%")
                ->orWhere('description', 'like', "%{$term}%");
        });
    }

    /** Soonest due date first; tasks with no due date last; then higher priority first. */
    public function scopeOrderByUrgency(Builder $query): Builder
    {
        return $query
            ->orderByRaw('due_date IS NULL')
            ->orderBy('due_date')
            ->orderByRaw("CASE priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END");
    }
}