<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Schedule extends Model {

    use HasFactory;

    public const DAYS = [
        1 => 'Monday',
        2 => 'Tuesday',
        3 => 'Wednesday',
        4 => 'Thursday',
        5 => 'Friday',
        6 => 'Saturday',
        7 => 'Sunday',
    ];

    protected $fillable = [
        'academic_year_id',
        'section_id',
        'subject_id',
        'day_of_week',
        'start_time',
        'end_time',
        'room',
        'notes',
    ];

    protected $casts = [
        'day_of_week' => 'integer',
    ];

    protected $appends = ['day_name', 'start_time_short', 'end_time_short'];

    /* ---------- Relationships ---------- */

    public function academicYear(): BelongsTo {

        return $this->belongsTo(AcademicYear::class);
    }

    public function section(): BelongsTo {

        return $this->belongsTo(Section::class);
    }

    public function subject(): BelongsTo {

        return $this->belongsTo(Subject::class);
    }

    public function getDayNameAttribute(): string {
        return self::DAYS[$this->day_of_week] ?? '';
    }

    public function getStartTimeShortAttribute(): string {

        return substr((string) $this->start_time, 0, 5);
    }

    public function getEndTimeShortAttribute(): string {

        return substr((string) $this->end_time, 0, 5);
    }

    public function scopeForYear(Builder $query, int $academicYearId): Builder {

        return $query->where('academic_year_id', $academicYearId);
    }
    
    #[Scope]
    public function onDay(Builder $query, int $day): Builder {

        return $query->where('day_of_week', $day);
    }
     
    #[Scope]
    public function overlapping(Builder $query, string $start, string $end): Builder {

        return $query->where('start_time', '<', $end)
            ->where('end_time', '>', $start);
    }
    
    #[Scope]
    public function ordered(Builder $query): Builder {

        return $query->orderBy('day_of_week')->orderBy('start_time');
    }
}