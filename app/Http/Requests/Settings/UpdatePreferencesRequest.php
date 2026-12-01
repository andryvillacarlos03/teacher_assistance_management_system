<?php

namespace App\Http\Requests\Settings;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePreferencesRequest extends FormRequest {

    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array {
        
        return [
            'schoolName'     => ['nullable', 'string', 'max:255'],
            'teacherTitle'   => ['required', 'string', 'max:100'],
            'landing'        => ['required', Rule::in([
                'dashboard', 'schedule', 'lesson-plans', 'tasks',
                'materials', 'students', 'attendance', 'grades',
            ])],
            'timeFormat'     => ['required', Rule::in(['12h', '24h'])],
            'timetableStart' => ['required', 'integer', 'between:0,23'],
            'timetableEnd'   => ['required', 'integer', 'between:1,24', 'gt:timetableStart'],
            'autoLock'       => ['required', Rule::in(['0', '5', '15', '30', '60'])],
        ];
    }

    public function messages(): array
    {
        return [
            'timetableEnd.gt' => 'The timetable end hour must be later than the start hour.',
        ];
    }
}