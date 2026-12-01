<?php

use App\Http\Controllers\Settings\AcademicYearSetup\AcademicYearController;
use App\Http\Controllers\Settings\AcademicYearSetup\GradeLevelController;
use App\Http\Controllers\Settings\AcademicYearSetup\GradingPeriodController;
use App\Http\Controllers\Settings\AcademicYearSetup\SectionController;
use App\Http\Controllers\Settings\AcademicYearSetup\SubjectController;
use App\Http\Controllers\Settings\Backup\BackupController;
use App\Http\Controllers\Settings\Main\SettingsController;
use App\Http\Controllers\Settings\ProfileAndPreferences\ProfileController;
use App\Http\Controllers\Settings\ProfileAndPreferences\PreferencesController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth')->group(function () {

    Route::get('settings', [SettingsController::class, 'index'])->name('settings.index');

    // Profile & Preferences
    Route::prefix('settings/profile')->name('profile.')->group(function () {
        Route::patch('/', [ProfileController::class, 'update'])->name('update');     // name, email, optional new password
        Route::delete('/', [ProfileController::class, 'destroy'])->name('destroy');
    });

    Route::prefix('settings/preferences')->name('preferences.')->group(function () {
        Route::patch('/', [PreferencesController::class, 'update'])->name('update');
    });

    // Keeps Breeze's default links (route('profile.edit')) working.
    Route::get('profile', fn () => redirect()->route('settings.index'))->name('profile.edit');

    Route::prefix('settings/academic-years')->name('academic-years.')->group(function () {
        Route::post('/', [AcademicYearController::class, 'store'])->name('store');
        Route::put('{academicYear:id}', [AcademicYearController::class, 'update'])->name('update');
        Route::patch('{academicYear:id}/activate', [AcademicYearController::class, 'activate'])->name('activate');
        Route::delete('{academicYear:id}', [AcademicYearController::class, 'destroy'])->name('destroy');
    });

    Route::prefix('settings/grade-levels')->name('grade-levels.')->group(function () {
        Route::post('/', [GradeLevelController::class, 'store'])->name('store');
        Route::put('{gradeLevel:id}', [GradeLevelController::class, 'update'])->name('update');
        Route::delete('{gradeLevel:id}', [GradeLevelController::class, 'destroy'])->name('destroy');
    });

    Route::prefix('settings/academic-years/{academicYear:id}/grading-periods')
        ->name('grading-periods.')
        ->scopeBindings()
        ->group(function () {
            Route::post('/', [GradingPeriodController::class, 'store'])->name('store');
            Route::put('{gradingPeriod}', [GradingPeriodController::class, 'update'])->name('update');
            Route::delete('{gradingPeriod}', [GradingPeriodController::class, 'destroy'])->name('destroy');
        });

    Route::prefix('settings/academic-years/{academicYear:id}/sections')
        ->name('sections.')
        ->scopeBindings()
        ->group(function () {
            Route::post('/', [SectionController::class, 'store'])->name('store');
            Route::post('copy', [SectionController::class, 'copy'])->name('copy');
            Route::put('{section:id}', [SectionController::class, 'update'])->name('update');
            Route::delete('{section:id}', [SectionController::class, 'destroy'])->name('destroy');
        });

    Route::prefix('settings/subjects')->name('subjects.')->group(function () {
        Route::post('/', [SubjectController::class, 'store'])->name('store');
        Route::put('{subject:id}', [SubjectController::class, 'update'])->name('update');
        Route::delete('{subject:id}', [SubjectController::class, 'destroy'])->name('destroy');
    });

    Route::prefix('settings/backups')->name('backups.')->group(function () {
        Route::post('/', [BackupController::class, 'store'])->name('store');
        Route::post('restore-upload', [BackupController::class, 'restoreUpload'])->name('restore-upload');
        Route::put('auto', [BackupController::class, 'updateAuto'])->name('auto');
        Route::put('folder', [BackupController::class, 'updateFolder'])->name('folder');
        Route::post('{backup}/verify', [BackupController::class, 'verify'])->name('verify');
        Route::post('{backup}/restore', [BackupController::class, 'restore'])->name('restore');
        Route::delete('{backup}', [BackupController::class, 'destroy'])->name('destroy');
    });

});