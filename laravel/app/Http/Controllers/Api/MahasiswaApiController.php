<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\DetailPresensi;

class MahasiswaApiController extends Controller
{
    // Mahasiswa melihat riwayat absen diri sendiri
    public function riwayatKehadiran(Request $request)
    {
        $riwayat = DetailPresensi::with(['sesiPresensi.jadwal.mataKuliah', 'sesiPresensi.jadwal.dosen'])
            ->where('mahasiswa_id', $request->user()->id)
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'message' => 'Berhasil mengambil riwayat kehadiran mahasiswa',
            'data' => $riwayat
        ], 200);
    }
}