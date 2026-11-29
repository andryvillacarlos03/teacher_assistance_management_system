<?php

use App\Http\Controllers\Schedule\ScheduleController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth'])->group(function () {
   
   Route::controller(ScheduleController::class)
        ->prefix('schedule')
        ->name('schedule.')
        ->group(function () {

            Route::get('/', 'index')->name('index');
            Route::get('/print', 'print')->name('print');
            Route::post('/', 'store')->name('store');
            Route::put('/{schedule}', 'update')->name('update');
            Route::delete('/{schedule}', 'destroy')->name('destroy');
        });
    
});

