<?php

namespace App\Http\Requests\Settings;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * Name and email are always required. The password block is optional:
     * leave `password` empty to keep the current one. When a new password
     * is entered, the current password must be confirmed first.
     */
public function rules(): array
{
    return [
        'name'  => ['required', 'string', 'max:255'],
        'email' => [
            'required', 'string', 'lowercase', 'max:255',
            Rule::unique(User::class)->ignore($this->user()->id),
        ],
        'recovery_email' => [
            'nullable', 'email', 'lowercase', 'max:255',
            Rule::unique(User::class, 'recovery_email')->ignore($this->user()->id),
        ],

        'current_password' => ['nullable', 'required_with:password', 'current_password'],
        'password'         => ['nullable', 'confirmed', Password::defaults()],
    ];
}

    public function messages(): array
    {
        return [
            'current_password.required_with' => 'Enter your current password to set a new one.',
            'current_password.current_password' => 'The current password is incorrect.',
        ];
    }
}