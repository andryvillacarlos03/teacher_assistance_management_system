<?php

namespace App\Http\Controllers\Task;

use App\Enums\TaskStatus;
use App\Http\Requests\StoreTaskUpdateRequest;
use App\Http\Requests\TaskRequest;
use App\Models\Task;
use App\Services\TaskService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use App\Http\Controllers\Controller;

class TaskController extends Controller
{
    public function __construct(private readonly TaskService $tasks)
    {
    }

    /**
     * One page holds the All tasks, Checking queue and Overdue views.
     */
    public function index(): Response
    {
        return Inertia::render('Tasks', [
            'tasks' => $this->tasks->all(),
            ...$this->tasks->classOptions(),
        ]);
    }

    public function store(TaskRequest $request): RedirectResponse
    {
        $this->tasks->create($request->validated());

        return back()->with('success', 'Task added.');
    }

    public function update(TaskRequest $request, Task $task): RedirectResponse
    {
        $this->tasks->update($task, $request->validated());

        return back()->with('success', 'Task saved.');
    }

    /**
     * Quick status change (completion circle, reopen).
     */
    public function updateStatus(Request $request, Task $task): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::enum(TaskStatus::class)],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $this->tasks->changeStatus($task, TaskStatus::from($data['status']), $data['notes'] ?? null);

        return back()->with('success', 'Status updated.');
    }

    /**
     * Checking queue counter: absolute `checked_items` or relative `delta`.
     */
    public function updateProgress(Request $request, Task $task): RedirectResponse
    {
        $data = $request->validate([
            'checked_items' => ['required_without:delta', 'nullable', 'integer', 'min:0'],
            'delta' => ['required_without:checked_items', 'nullable', 'integer', 'between:-1000,1000'],
        ]);

        $this->tasks->updateProgress(
            $task,
            isset($data['checked_items']) ? (int) $data['checked_items'] : null,
            isset($data['delta']) ? (int) $data['delta'] : null,
        );

        return back();
    }

    /**
     * Add a progress note, optionally with a status change.
     */
    public function storeUpdate(StoreTaskUpdateRequest $request, Task $task): RedirectResponse
    {
        $data = $request->validated();

        $this->tasks->addUpdate(
            $task,
            isset($data['status']) ? TaskStatus::from($data['status']) : null,
            $data['notes'] ?? null,
        );

        return back()->with('success', 'Progress note added.');
    }

    public function destroy(Task $task): RedirectResponse
    {
        $this->tasks->delete($task);

        return back()->with('success', 'Task deleted.');
    }
}