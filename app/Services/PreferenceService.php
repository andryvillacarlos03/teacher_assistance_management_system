<?php

namespace App\Services;

use App\Models\User;
use App\Models\UserPreference;

class PreferenceService {
    
    private const MAP = [
        'schoolName'     => 'school_name',
        'teacherTitle'   => 'teacher_title',
        'landing'        => 'landing',
        'timeFormat'     => 'time_format',
        'timetableStart' => 'timetable_start',
        'timetableEnd'   => 'timetable_end',
        'autoLock'       => 'auto_lock',
    ];

    public function forUser(User $user): UserPreference {

        return UserPreference::firstOrCreate(['user_id' => $user->id])->refresh();
    }

    public function get(User $user): array {

        $p = $this->forUser($user);

        return [
            'schoolName'     => $p->school_name ?? '',
            'teacherTitle'   => $p->teacher_title,
            'landing'        => $p->landing,
            'timeFormat'     => $p->time_format,
            'timetableStart' => $p->timetable_start,
            'timetableEnd'   => $p->timetable_end,
            'autoLock'       => (string) $p->auto_lock,   
        ];
    }

    public function update(User $user, array $input): UserPreference {

        $data = [];

        foreach (self::MAP as $key => $column) {
            if (array_key_exists($key, $input)) {
                $data[$column] = $input[$key];
            }
        }

        if (array_key_exists('school_name', $data) && $data['school_name'] === '') {
            $data['school_name'] = null;
        }

        return tap($this->forUser($user))->update($data);
    }
}