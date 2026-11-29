<?php

namespace App\Http\Requests\Schedule;

use Illuminate\Foundation\Http\FormRequest;

class ScheduleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // single-teacher app; routes are already behind auth
    }

    public function rules(): array
    {
        return [
            'academic_year_id' => ['required', 'integer', 'exists:academic_years,id'],
            'section_id'       => ['required', 'integer', 'exists:sections,id'],
            'subject_id'       => ['required', 'integer', 'exists:subjects,id'],
            'days'             => ['required', 'array', 'min:1'],
            'days.*'           => ['integer', 'between:1,7', 'distinct'],
            'start_time'       => ['required', 'date_format:H:i'],
            'end_time'         => ['required', 'date_format:H:i', 'after:start_time'],
            'room'             => ['nullable', 'string', 'max:50'],
            'notes'            => ['nullable', 'string', 'max:500'],
        ];
    }

    public function attributes(): array
    {
        return [
            'academic_year_id' => 'academic year',
            'section_id'       => 'section',
            'subject_id'       => 'subject',
            'days'             => 'days',
            'days.*'           => 'day',
            'start_time'       => 'start time',
            'end_time'         => 'end time',
        ];
    }
}