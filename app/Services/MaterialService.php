<?php

namespace App\Services;

use App\Models\TeachingResource;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\UploadedFile;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class MaterialService
{
    public function paginate(array $filters, int $perPage = 15): LengthAwarePaginator
    {
        return TeachingResource::with([
                'subject:id,name',
                'lessonPlans' => fn ($q) => $q
                    ->select('lesson_plans.id', 'lesson_plans.topic', 'lesson_plans.lesson_date', 'lesson_plans.section_id')
                    ->with('section:id,name'),
            ])
            ->withCount('lessonPlans')
            ->filter($filters)
            ->orderedBy($filters['sort'] ?? null)
            ->paginate($perPage)
            ->withQueryString();
    }

    /** Files per category across the whole library (for the category chips). */
    public function categoryCounts(): array
    {
        return TeachingResource::query()
            ->selectRaw('category, count(*) as total')
            ->groupBy('category')
            ->pluck('total', 'category')
            ->all();
    }

    /** Library totals. */
    public function stats(): array
    {
        return [
            'count' => TeachingResource::count(),
            'size'  => (int) TeachingResource::sum('file_size'),
        ];
    }

    public function store(UploadedFile $file, array $data): TeachingResource
    {
        $stored = $this->storeFile($file);

        try {
            return DB::transaction(fn () => TeachingResource::create(array_merge($data, $stored)));
        } catch (Throwable $e) {
            // Do not leave an orphan file behind if the record could not be saved
            $this->disk()->delete($stored['file_path']);
            throw $e;
        }
    }

    /**
     * Update details; optionally replace the file.
     * The old file is removed only after the new one is saved.
     */
    public function update(TeachingResource $resource, array $data, ?UploadedFile $replacement = null): TeachingResource
    {
        $oldPath = $resource->file_path;
        $stored = $replacement ? $this->storeFile($replacement) : [];

        try {
            DB::transaction(fn () => $resource->update(array_merge($data, $stored)));
        } catch (Throwable $e) {
            if ($stored) {
                $this->disk()->delete($stored['file_path']);
            }
            throw $e;
        }

        if ($stored) {
            $this->disk()->delete($oldPath);
        }

        return $resource->refresh();
    }

    /**
     * Deleting a resource also detaches it from lesson plans (pivot cascades).
     */
    public function delete(TeachingResource $resource): void
    {
        $path = $resource->file_path;

        DB::transaction(fn () => $resource->delete());

        $this->disk()->delete($path);
    }

    /** Stream the file for viewing in the app (PDF / images open inline). */
    public function open(TeachingResource $resource): StreamedResponse
    {
        return $this->disk()->response(
            $resource->file_path,
            $resource->original_name,
        );
    }

    /** Force a download. */
    public function download(TeachingResource $resource): StreamedResponse
    {
        return $this->disk()->download(
            $resource->file_path,
            $resource->original_name,
        );
    }

    /* ---------- Internals ---------- */

    /**
     * Storage::disk() is typed as the Filesystem contract, which does not declare
     * response() or download(). The real object is a FilesystemAdapter, which does.
     */
    private function disk(): FilesystemAdapter
    {
        /** @var FilesystemAdapter $disk */
        $disk = Storage::disk(TeachingResource::DISK);

        return $disk;
    }

    private function storeFile(UploadedFile $file): array
    {
        // Read metadata before the file is moved
        $meta = [
            'original_name' => $file->getClientOriginalName(),
            'extension'     => strtolower($file->getClientOriginalExtension()),
            'mime_type'     => $file->getMimeType() ?? $file->getClientMimeType(),
            'file_size'     => $file->getSize(),
        ];

        // Random file name on a private disk, grouped by year
        $path = $file->store('materials/' . now()->format('Y'), TeachingResource::DISK);

        return array_merge($meta, ['file_path' => $path]);
    }
}