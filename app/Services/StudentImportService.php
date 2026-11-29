<?php

namespace App\Services;

use App\Models\AcademicYear;
use App\Models\Enrollment;
use App\Models\Section;
use App\Models\Student;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class StudentImportService {

    private const MAX_ROWS = 500;

    private const ALIASES = [
        'student_number' => ['student_number', 'student_no', 'student_id', 'lrn', 'id_number'],
        'last_name'      => ['last_name', 'lastname', 'surname', 'family_name'],
        'first_name'     => ['first_name', 'firstname', 'given_name'],
        'middle_name'    => ['middle_name', 'middlename', 'middle'],
        'suffix'         => ['suffix', 'ext'],
    ];

   /** @return array{created:int, enrolled:int, skipped:int, matched:int} */
public function import(UploadedFile $file, AcademicYear $year, Section $section): array {

    $rows   = $this->read($file);
    $errors = $this->check($rows);

    if ($errors) {
        $shown = array_slice($errors, 0, 8);
        if (count($errors) > 8) {
            $shown[] = 'and ' . (count($errors) - 8) . ' more.';
        }
        throw ValidationException::withMessages(['file' => "Nothing was imported.\n" . implode("\n", $shown)]);
    }

    $result = ['created' => 0, 'enrolled' => 0, 'skipped' => 0, 'matched' => 0];

    DB::transaction(function () use ($rows, $year, $section, &$result) {
        foreach ($rows as $row) {
            $student = $this->findExisting($row, $result);

            // The same student is already on this school year's list.
            if ($student && Enrollment::query()->where('student_id', $student->id)->forYear($year)->exists()) {
                $result['skipped']++;
                continue;
            }

            $isNew = ! $student;

            if ($student?->trashed()) {
                $student->restore();   // an archived student who is back on your list
            }

            $student ??= Student::create(Arr::only($row, ['student_number', 'first_name', 'middle_name', 'last_name', 'suffix']));

            Enrollment::create([
                'student_id' => $student->id, 'academic_year_id' => $year->id,
                'section_id' => $section->id, 'status' => 'active',
            ]);

            $result[$isNew ? 'created' : 'enrolled']++;
        }
    });

    return $result;
}

    private function read(UploadedFile $file): array {

        $handle = fopen($file->getRealPath(), 'r');
        $header = fgetcsv($handle);

        if (! $header) {
            throw ValidationException::withMessages(['file' => 'The file is empty.']);
        }

        $header[0] = preg_replace('/^\xEF\xBB\xBF/', '', (string) $header[0]);   // Excel's byte-order mark
        $header    = array_map(fn ($h) => preg_replace('/[\s\-]+/', '_', strtolower(trim((string) $h))), $header);

        $columns = [];
        foreach (self::ALIASES as $field => $names) {
            foreach ($names as $name) {
                if (($i = array_search($name, $header, true)) !== false) {
                    $columns[$field] = $i;
                    break;
                }
            }
        }

        if (! isset($columns['last_name'], $columns['first_name'])) {
            throw ValidationException::withMessages(['file' => 'The file needs “last_name” and “first_name” columns. Download the template to see the format.']);
        }

        $rows = [];
        $line = 1;

        while (($cells = fgetcsv($handle)) !== false) {
            $line++;
            if (count(array_filter($cells, fn ($c) => trim((string) $c) !== '')) === 0) {
                continue;
            }
            if (count($rows) >= self::MAX_ROWS) {
                throw ValidationException::withMessages(['file' => 'Import up to ' . self::MAX_ROWS . ' students at a time.']);
            }

            $row = ['line' => $line];
            foreach (array_keys(self::ALIASES) as $field) {
                $value = isset($columns[$field]) ? trim((string) ($cells[$columns[$field]] ?? '')) : '';
                // Excel on Windows often saves as Windows-1252: keep names like "Peña" intact.
                $row[$field] = $value === '' ? null : (mb_check_encoding($value, 'UTF-8') ? $value : mb_convert_encoding($value, 'UTF-8', 'Windows-1252'));
            }
            $rows[] = $row;
        }
        fclose($handle);

        if ($rows === []) {
            throw ValidationException::withMessages(['file' => 'The file has no students.']);
        }

        return $rows;
    }

    private function check(array $rows): array {

        $errors = [];
        $seen   = [];

        foreach ($rows as $row) {
            if (! $row['last_name'])  { $errors[] = "Row {$row['line']}: last name is missing."; }
            if (! $row['first_name']) { $errors[] = "Row {$row['line']}: first name is missing."; }

            if ($n = $row['student_number']) {
                if (mb_strlen($n) > 30) { $errors[] = "Row {$row['line']}: student number is longer than 30 characters."; }
                if (isset($seen[mb_strtolower($n)])) {
                    $errors[] = "Row {$row['line']}: student number {$n} also appears on row {$seen[mb_strtolower($n)]}.";
                }
                $seen[mb_strtolower($n)] = $row['line'];
            }
        }

        return $errors;
    }

    /**
 * The student this row refers to, or null if it is a new student.
 * A student number is the safest match. Without one, an exact name match is used.
 */
private function findExisting(array $row, array &$result): ?Student {

    if (filled($row['student_number'])) {
        return Student::withTrashed()->where('student_number', $row['student_number'])->first();
    }

    $matches = Student::withTrashed()
        ->whereRaw('lower(first_name) = ?', [mb_strtolower($row['first_name'])])
        ->whereRaw('lower(last_name) = ?', [mb_strtolower($row['last_name'])])
        // If the row has a middle name, the student must have the same one or none on record.
        ->when($row['middle_name'], fn ($q) => $q->whereRaw(
            "lower(coalesce(middle_name, '')) in (?, '')", [mb_strtolower($row['middle_name'])]
        ))
        ->get();

    if ($matches->count() > 1) {
        throw ValidationException::withMessages(['file' =>
            "Nothing was imported.\nRow {$row['line']}: more than one student is named {$row['first_name']} {$row['last_name']}. Add a student number to this row."]);
    }

    if ($matches->isNotEmpty()) {
        $result['matched']++;
    }

    return $matches->first();
}
}