<?php

namespace App\Services;

use App\Enums\TaskCategory;
use App\Enums\TaskStatus;
use App\Models\Task;
use Illuminate\Support\Arr;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class TaskService
{
    /**
     * All tasks with their progress history. The React page filters, searches
     * and sorts client-side; a single teacher's task list stays small.
     */
    public function all(): Collection
    {
        return Task::query()->with('updates')->orderByUrgency()->get();
    }

    /**
     * Create a task and record its first history entry.
     */
    public function create(array $data): Task
    {
        return DB::transaction(function () use ($data) {
            $status = TaskStatus::tryFrom($data['status'] ?? '') ?? TaskStatus::Pending;

            $task = Task::create([
                ...$this->normalizeProgress($data, $status),
                'status' => $status,
                'completed_at' => $status === TaskStatus::Completed ? now() : null,
            ]);

            $task->updates()->create(['status' => $status, 'notes' => 'Task created.']);

            return $task;
        });
    }

    /**
     * Update task details. If the status changed, it goes through changeStatus()
     * so the change is logged in the progress history.
     */
    public function update(Task $task, array $data): Task
    {
        return DB::transaction(function () use ($task, $data) {
            $newStatus = isset($data['status']) ? TaskStatus::from($data['status']) : $task->status;

            $task->update($this->normalizeProgress(Arr::except($data, ['status']), $newStatus));

            if ($newStatus !== $task->status) {
                $this->changeStatus($task, $newStatus);
            }

            return $task->refresh();
        });
    }

    /**
     * Change status, keep completed_at in sync, and append to the history.
     * Completing a checking task marks every paper as checked.
     */
    public function changeStatus(Task $task, TaskStatus $status, ?string $notes = null): Task
    {
        return DB::transaction(function () use ($task, $status, $notes) {
            $attributes = [
                'status' => $status,
                'completed_at' => $status === TaskStatus::Completed ? ($task->completed_at ?? now()) : null,
            ];

            if ($status === TaskStatus::Completed
                && $task->category === TaskCategory::Checking
                && $task->total_items > 0) {
                $attributes['checked_items'] = $task->total_items;
            }

            $task->update($attributes);

            $task->updates()->create([
                'status' => $status,
                'notes' => filled($notes) ? $notes : "Status changed to {$status->label()}.",
            ]);

            return $task->refresh();
        });
    }

    /**
     * Add a progress note. If the status differs from the current one it also
     * changes the status.
     */
    public function addUpdate(Task $task, ?TaskStatus $status, ?string $notes): Task
    {
        if ($status !== null && $status !== $task->status) {
            return $this->changeStatus($task, $status, $notes);
        }

        if (blank($notes)) {
            return $task; // nothing to record
        }

        $task->updates()->create(['status' => $task->status, 'notes' => $notes]);

        return $task->refresh();
    }

    /**
     * Update the "papers checked" counter of a checking task.
     *
     * Pass either an absolute value ($checked) or a relative $delta. The relative
     * form is safe for rapid +/- clicks because it does not depend on what the
     * browser last saw.
     *
     * Reaching the total completes the task; the first checked paper moves a
     * pending task to In Progress.
     */
    public function updateProgress(Task $task, ?int $checked = null, ?int $delta = null): Task
    {
        if ($task->category !== TaskCategory::Checking || $task->total_items < 1) {
            return $task;
        }

        return DB::transaction(function () use ($task, $checked, $delta) {
            $task->refresh();

            $target = $checked ?? ($task->checked_items + ($delta ?? 0));
            $target = max(0, min($target, $task->total_items));

            $previous = $task->status;
            $status = $previous;

            if ($target === $task->total_items) {
                $status = TaskStatus::Completed;
            } elseif ($target > 0 && $previous === TaskStatus::Pending) {
                $status = TaskStatus::InProgress;
            }

            $task->update([
                'checked_items' => $target,
                'status' => $status,
                'completed_at' => $status === TaskStatus::Completed ? ($task->completed_at ?? now()) : null,
            ]);

            if ($status === TaskStatus::Completed && $previous !== TaskStatus::Completed) {
                $task->updates()->create([
                    'status' => TaskStatus::Completed,
                    'notes' => "All {$task->total_items} papers checked.",
                ]);
            }

            return $task->refresh();
        });
    }

    public function delete(Task $task): void
    {
        $task->delete(); // task_updates are removed via cascade
    }

    /**
     * Counts and short lists for the dashboard.
     */
    public function dashboardSummary(int $limit = 5): array
    {
        return [
            'overdue' => Task::overdue()->orderByUrgency()->limit($limit)->get(),
            'due_soon' => Task::dueSoon()->orderByUrgency()->limit($limit)->get(),
            'checking_queue' => Task::checking()->open()->orderByUrgency()->limit($limit)->get(),
            'counts' => [
                'overdue' => Task::overdue()->count(),
                'due_soon' => Task::dueSoon()->count(),
                'pending' => Task::where('status', TaskStatus::Pending->value)->count(),
                'in_progress' => Task::where('status', TaskStatus::InProgress->value)->count(),
                'checking' => Task::checking()->open()->count(),
            ],
        ];
    }

    /**
     * Subjects and sections for the optional "class" fields on the task form.
     * Queries the tables directly so this service does not depend on the
     * Phase 2 models. "active" marks sections of the active academic year.
     */
    public function classOptions(): array
    {
        return [
            'subjects' => DB::table('subjects')->orderBy('name')->get(['id', 'name']),
            'sections' => DB::table('sections')
                ->leftJoin('academic_years', 'academic_years.id', '=', 'sections.academic_year_id')
                ->orderBy('sections.name')
                ->get(['sections.id', 'sections.name', 'academic_years.is_active'])
                ->map(fn ($s) => [
                    'id' => $s->id,
                    'name' => $s->name,
                    'active' => (bool) $s->is_active,
                ]),
        ];
    }

    /* ---------------------------------------------------------------
     | Internals
     |--------------------------------------------------------------- */

    /**
     * Item counters only apply to checking tasks, and a completed checking task
     * has every item checked.
     */
    private function normalizeProgress(array $data, TaskStatus $status): array
    {
        $isChecking = TaskCategory::tryFrom($data['category'] ?? '') === TaskCategory::Checking;

        if (! $isChecking) {
            return [...$data, 'total_items' => 0, 'checked_items' => 0];
        }

        $total = (int) ($data['total_items'] ?? 0);
        $checked = min((int) ($data['checked_items'] ?? 0), $total);

        if ($status === TaskStatus::Completed && $total > 0) {
            $checked = $total;
        }

        return [...$data, 'total_items' => $total, 'checked_items' => $checked];
    }
}