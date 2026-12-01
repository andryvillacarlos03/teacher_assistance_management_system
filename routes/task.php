<?php

// Add to routes/web.php:
//
//   require __DIR__.'/tasks.php';

use App\Http\Controllers\Task\TaskController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth')->prefix('tasks')->name('tasks.')->group(function () {
    Route::get('/', [TaskController::class, 'index'])->name('index');
    Route::post('/', [TaskController::class, 'store'])->name('store');
    Route::put('/{task}', [TaskController::class, 'update'])->name('update');
    Route::delete('/{task}', [TaskController::class, 'destroy'])->name('destroy');

    Route::patch('/{task}/status', [TaskController::class, 'updateStatus'])->name('status');
    Route::patch('/{task}/progress', [TaskController::class, 'updateProgress'])->name('progress');
    Route::post('/{task}/updates', [TaskController::class, 'storeUpdate'])->name('updates.store');
});