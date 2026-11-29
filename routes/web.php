<?php

use App\Http\Controllers\ProfileController;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use App\Models\User;
use App\Http\Controllers\LessonPlan\LessonPlanController;
use App\Http\Controllers\Material\MaterialController;

Route::get('/', function () {

    if(User::exists()) {
       return redirect()->route('register');
    }

    return Auth::check()
        ? redirect()->route('dashboard')
        : redirect()->route('login');

})->name('entry');

Route::middleware(['auth'])->group(function () {

    Route::get('/dashboard', fn() => Inertia::render('Dashboard'))->name('dashboard');

    Route::get('/schedule', fn() => Inertia::render('Schedule'))->name('schedule');

    Route::get('/lesson-plans', fn() => Inertia::render('LessonPlan'))->name('lesson-plan');

    Route::get('/tasks', fn() => Inertia::render('Tasks'))->name('tasks');

    Route::get('/materials', fn() => Inertia::render('Materials'))->name('materials');

    Route::get('/students', fn() => Inertia::render('Students'))->name('students');

    Route::get('/attendance', fn() => Inertia::render('Attendance'))->name('attendance');

    Route::get('/grades', fn() => Inertia::render('Grades'))->name('grades');

    Route::resource('materials', MaterialController::class)
    ->only(['index', 'store', 'update', 'destroy'])
    ->parameters(['materials' => 'teachingResource']);

    Route::get('/materials/{teachingResource}/open', [MaterialController::class, 'open'])->name('materials.open');
    Route::get('/materials/{teachingResource}/download', [MaterialController::class, 'download'])->name('materials.download');

    /* ---------- Lesson plans ---------- */
    Route::resource('lesson-plans', LessonPlanController::class)
        ->parameters(['lesson-plans' => 'lessonPlan']);

    Route::post('/lesson-plans/{lessonPlan}/duplicate', [LessonPlanController::class, 'duplicate'])->name('lesson-plans.duplicate');
    Route::patch('/lesson-plans/{lessonPlan}/status', [LessonPlanController::class, 'updateStatus'])->name('lesson-plans.status');

});

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';
require __DIR__.'/setting.php';
require __DIR__.'/student.php';
require __DIR__.'/schedule.php';
