<?php

use App\Http\Controllers\Students\StudentController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Students\PromotionController;
use App\Http\Controllers\Students\StudentImportController;

Route::middleware('auth')->prefix('students')->name('students.')->group(function () {
    Route::get('/', [StudentController::class, 'index'])->name('index');
    Route::post('/', [StudentController::class, 'store'])->name('store');
    Route::put('{student}', [StudentController::class, 'update'])->name('update');
    Route::delete('{student}', [StudentController::class, 'destroy'])->name('destroy');
    Route::patch('{student}/restore', [StudentController::class, 'restore'])
        ->withTrashed()->name('restore');
    Route::get('promotion', [PromotionController::class, 'create'])->name('promotion');
    Route::post('promotion', [PromotionController::class, 'store'])->name('promotion.store');
    Route::get('import/template', [StudentImportController::class, 'template'])->name('import.template');
    Route::post('import', [StudentImportController::class, 'store'])->name('import');
    Route::get('search', [StudentController::class, 'search'])->name('search');
Route::post('{student}/merge', [StudentController::class, 'merge'])->withTrashed()->name('merge');
});