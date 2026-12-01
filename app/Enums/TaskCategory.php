<?php

namespace App\Enums;

enum TaskCategory: string
{
    case LessonPreparation = 'lesson_preparation';
    case Checking = 'checking';
    case Examination = 'examination';
    case Paperwork = 'paperwork';
    case GradeEncoding = 'grade_encoding';
    case Other = 'other';

    public function label(): string
    {
        return match ($this) {
            self::LessonPreparation => 'Lesson Preparation',
            self::Checking => 'Checking',
            self::Examination => 'Examination',
            self::Paperwork => 'Paperwork',
            self::GradeEncoding => 'Grade Encoding',
            self::Other => 'Other',
        };
    }
}