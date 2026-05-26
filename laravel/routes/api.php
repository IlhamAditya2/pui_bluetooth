<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthApiController;
use App\Http\Controllers\Api\PresensiController;
use App\Models\Jadwal;
use App\Http\Controllers\Api\AdminApiController;
use App\Http\Controllers\Api\DosenApiController;
use App\Http\Controllers\Api\MahasiswaApiController;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');


// ==========================================
// ROUTE PUBLIC (TIDAK BUTUH TOKEN)
// ==========================================
Route::post('/login', [AuthApiController::class, 'login']);

// ==========================================
// ROUTE PRIVATE (WAJIB BAWA TOKEN)
// ==========================================
Route::middleware('auth:sanctum')->group(function () {
    
    // Cek User Auth & Logout
    Route::get('/user', function (Request $request) {
        return response()->json($request->user());
    });
    Route::post('/logout', [AuthApiController::class, 'logout']);

    // ==========================================
    // ROUTE ADMIN
    // ==========================================
    Route::prefix('admin')->group(function () {
        Route::get('/dashboard', [AdminApiController::class, 'dashboard']);
        Route::get('/users/detail/{id}', [AdminApiController::class, 'detailDosen']);
        Route::get('/matkul/detail/{id}', [AdminApiController::class, 'detailMatkul']);
        
        // CRUD User
        Route::get('/users/{role}', [AdminApiController::class, 'indexUser']);
        Route::post('/users', [AdminApiController::class, 'storeUser']);
        Route::delete('/users/{id}', [AdminApiController::class, 'deleteUser']);
        
        // CRUD Matkul
        Route::get('/matkul', [AdminApiController::class, 'indexMatkul']);
        Route::post('/matkul', [AdminApiController::class, 'storeMatkul']);
        
        // CRUD Jadwal
        Route::get('/jadwal', [AdminApiController::class, 'indexJadwal']);
        Route::post('/jadwal', [AdminApiController::class, 'storeJadwal']);
        
        // CRUD KRS
        Route::get('/krs', [AdminApiController::class, 'indexKrs']);
        Route::post('/krs', [AdminApiController::class, 'storeKrs']);
    });

    // ==========================================
    // ROUTE DOSEN
    // ==========================================
    Route::prefix('dosen')->group(function () {
        Route::get('/dashboard', [DosenApiController::class, 'dashboard']); // Menyambung ke DosenIndexScreen
        Route::get('/jadwal', [DosenApiController::class, 'jadwalDosen']);  // Menyambung ke DosenJadwalScreen
        Route::get('/jadwal/{jadwal_id}/sesi', [DosenApiController::class, 'riwayatSesi']);
        Route::get('/sesi/{sesi_id}/detail', [DosenApiController::class, 'detailSesi']);
        Route::post('/presensi/validasi/{detail_id}', [DosenApiController::class, 'ubahStatusKehadiran']);
    });

    // ==========================================
    // ROUTE MAHASISWA
    // ==========================================
    Route::prefix('mahasiswa')->group(function () {
        Route::get('/riwayat-kehadiran', [MahasiswaApiController::class, 'riwayatKehadiran']);
        Route::post('/bluetooth/register', [AuthApiController::class, 'updateBluetooth']);
    });

    // ==========================================
    // ROUTE CORE PRESENSI BLUETOOTH (Dipakai Aplikasi Scanner Dosen)
    // ==========================================
    Route::prefix('presensi')->group(function () {
        Route::post('/buka', [PresensiController::class, 'bukaSesi']);
        Route::post('/scan', [PresensiController::class, 'terimaDataScan']);
        Route::post('/tutup', [PresensiController::class, 'tutupSesi']);
    });

});