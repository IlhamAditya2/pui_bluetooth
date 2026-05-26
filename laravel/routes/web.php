<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\DosenController;
use App\Models\DetailPresensi;
use Illuminate\Support\Facades\Auth;

Route::get('/', function () {
    return view('welcome');
});