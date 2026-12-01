<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserPreference extends Model
{
    protected $fillable = [
        'user_id',
        'school_name',
        'teacher_title',
        'landing',
        'time_format',
        'timetable_start',
        'timetable_end',
        'auto_lock',
    ];

    protected function casts(): array
    {
        return [
            'timetable_start' => 'integer',
            'timetable_end'   => 'integer',
            'auto_lock'       => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}