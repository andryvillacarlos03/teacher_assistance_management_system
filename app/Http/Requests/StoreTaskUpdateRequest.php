<?php

namespace App\Http\Requests;

use App\Enums\TaskStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreTaskUpdateRequest extends FormRequest {

    public function authorize(): bool {
        return true;
    }

    public function rules(): array
    {
        return [
            'status' => ['nullable', Rule::enum(TaskStatus::class)],
            'notes' => ['required_without:status', 'nullable', 'string', 'max:2000'],
        ];
    }
}