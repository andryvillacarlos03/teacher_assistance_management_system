<?php

namespace App\Http\Requests\Material;

use App\Models\TeachingResource;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class MaterialRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        // On update the route has a resource; the file is then optional (replace only if sent)
        $isUpdate = $this->route('teachingResource') !== null;

        return [
            'file' => [
                $isUpdate ? 'nullable' : 'required',
                'file',
                'max:20480', // 20 MB
                'mimes:pdf,doc,docx,ppt,pptx,xls,xlsx,txt,png,jpg,jpeg,gif,webp',
            ],
            'title'       => ['required', 'string', 'max:255'],
            'category'    => ['required', Rule::in(array_keys(TeachingResource::CATEGORIES))],
            'subject_id'  => ['nullable', 'integer', 'exists:subjects,id'],
            'description' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return [
            'file.max'   => 'The file may not be larger than 20 MB.',
            'file.mimes' => 'Allowed files: PDF, Word, PowerPoint, Excel, text, and images.',
        ];
    }
}