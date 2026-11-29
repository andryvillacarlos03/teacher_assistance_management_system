<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Facades\Storage;

class TeachingResource extends Model
{
    use HasFactory;

    /** Private disk: files are never reachable through a public URL. */
    public const DISK = 'local';

    public const CATEGORIES = [
        'worksheet'    => 'Worksheet',
        'presentation' => 'Presentation',
        'reference'    => 'Reference',
        'assessment'   => 'Assessment / Exam',
        'image'        => 'Image',
        'other'        => 'Other',
    ];

    public const PREVIEWABLE = ['pdf', 'png', 'jpg', 'jpeg', 'gif', 'webp'];

    /** File-type filter groups, by extension. */
    public const TYPE_GROUPS = [
        'pdf'          => ['pdf'],
        'document'     => ['doc', 'docx', 'txt'],
        'presentation' => ['ppt', 'pptx'],
        'spreadsheet'  => ['xls', 'xlsx'],
        'image'        => ['png', 'jpg', 'jpeg', 'gif', 'webp'],
    ];

    protected $fillable = [
        'subject_id',
        'title',
        'category',
        'description',
        'file_path',
        'original_name',
        'extension',
        'mime_type',
        'file_size',
    ];

    protected $casts = [
        'file_size' => 'integer',
    ];

    // Never expose the storage path to the frontend
    protected $hidden = ['file_path'];

    protected $appends = ['category_label', 'file_size_human', 'is_previewable'];

    /* ---------- Relationships ---------- */

    public function subject(): BelongsTo
    {
        return $this->belongsTo(Subject::class);
    }

    public function lessonPlans(): BelongsToMany
    {
        return $this->belongsToMany(LessonPlan::class, 'lesson_plan_resources')->withTimestamps();
    }

    /* ---------- Accessors ---------- */

    public function getCategoryLabelAttribute(): string
    {
        return self::CATEGORIES[$this->category] ?? ucfirst((string) $this->category);
    }

    public function getFileSizeHumanAttribute(): string
    {
        $bytes = (float) $this->file_size;
        $units = ['B', 'KB', 'MB', 'GB'];
        $i = 0;

        while ($bytes >= 1024 && $i < count($units) - 1) {
            $bytes /= 1024;
            $i++;
        }

        return round($bytes, $i === 0 ? 0 : 1) . ' ' . $units[$i];
    }

    public function getIsPreviewableAttribute(): bool
    {
        return in_array(strtolower((string) $this->extension), self::PREVIEWABLE, true);
    }

    /* ---------- Helpers ---------- */

    public function fileExists(): bool
    {
        return Storage::disk(self::DISK)->exists($this->file_path);
    }

    /* ---------- Scopes ---------- */

    public function scopeFilter(Builder $query, array $filters): Builder
    {
        return $query
            ->when($filters['search'] ?? null, function ($q, $term) {
                $q->where(function ($q) use ($term) {
                    $q->where('title', 'like', "%{$term}%")
                        ->orWhere('description', 'like', "%{$term}%")
                        ->orWhere('original_name', 'like', "%{$term}%");
                });
            })
            ->when($filters['category'] ?? null, fn ($q, $v) => $q->where('category', $v))
            // 'none' = materials that are not tied to a subject
            ->when($filters['subject_id'] ?? null, fn ($q, $v) => $v === 'none'
                ? $q->whereNull('subject_id')
                : $q->where('subject_id', $v))
            ->when($filters['type'] ?? null, fn ($q, $v) => isset(self::TYPE_GROUPS[$v])
                ? $q->whereIn('extension', self::TYPE_GROUPS[$v])
                : $q);
    }

    public function scopeOrderedBy(Builder $query, ?string $sort): Builder
    {
        return match ($sort) {
            'name'  => $query->orderBy('title'),
            'size'  => $query->orderByDesc('file_size'),
            default => $query->orderByDesc('created_at')->orderByDesc('id'),
        };
    }
}