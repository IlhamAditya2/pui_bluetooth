<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\SesiPresensi;
use App\Models\DetailPresensi;
use App\Models\User;
use App\Models\Krs;
use Carbon\Carbon;

class PresensiController extends Controller
{
    // =========================================================================
    // 1. DOSEN KLIK "BUKA PRESENSI"
    // =========================================================================
    public function bukaSesi(Request $request)
    {
        $request->validate([
            'jadwal_id' => 'required|exists:jadwals,id'
        ]);

        $sesi = SesiPresensi::create([
            'jadwal_id' => $request->jadwal_id,
            'tanggal' => Carbon::today(),
            'waktu_buka' => Carbon::now(),
            'status' => 'aktif'
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Sesi presensi berhasil dibuka, scanning dimulai.',
            'sesi_id' => $sesi->id
        ]);
    }

    // =========================================================================
    // 2. BACKGROUND PROSES DARI RADAR DOSEN (Menerima Payload Array NIM)
    // =========================================================================
    public function terimaDataScan(Request $request)
    {
        $request->validate([
            'sesi_id' => 'required|exists:sesi_presensis,id',
            'scanned_bluetooth_ids' => 'required|array' // Tetap tangkap key ini, tapi isinya sudah array NIM dari HP Dosen
        ]);

        $sesi = SesiPresensi::where('id', $request->sesi_id)->where('status', 'aktif')->first();
        if (!$sesi) {
            return response()->json(['message' => 'Sesi presensi sudah ditutup atau tidak ada.'], 400);
        }

        // ROMBAK UTAMA 1: Cari mahasiswa berdasarkan nomor_induk (NIM) yang dikirim payload radar, bukan bluetooth_id!
        $mahasiswasTerdeteksi = User::where('role', 'mahasiswa')
                                    ->whereIn('nomor_induk', $request->scanned_bluetooth_ids)
                                    ->get();

        $hadirResponse = [];

        foreach ($mahasiswasTerdeteksi as $mhs) {
            // Cek apakah mahasiswa ini beneran ngambil matkul/jadwal ini lewat tabel KRS
            $isAmbilMatkul = Krs::where('mahasiswa_id', $mhs->id)
                                ->where('jadwal_id', $sesi->jadwal_id)
                                ->exists();
            
            if ($isAmbilMatkul) {
                // Update atau Buat detail presensi baru
                $detail = DetailPresensi::firstOrCreate(
                    ['sesi_presensi_id' => $sesi->id, 'mahasiswa_id' => $mhs->id]
                );

                // Jika baru pertama kali ketangkep, catat jam masuknya
                if (is_null($detail->waktu_pertama_terdeteksi)) {
                    $detail->waktu_pertama_terdeteksi = Carbon::now();
                    $detail->status_kehadiran = 'hadir'; // Set default status pas live scanning
                }
                
                // Selalu update waktu terakhir ketangkep (sebagai tanda dia masih di kelas)
                $detail->waktu_terakhir_terdeteksi = Carbon::now();
                
                // Hitung durasi langsung (selisih waktu pertama dan terakhir)
                $durasi = $detail->waktu_pertama_terdeteksi->diffInMinutes($detail->waktu_terakhir_terdeteksi);
                $detail->total_durasi_menit = $durasi;
                
                $detail->save();

                // ROMBAK UTAMA 2: Susun data respons realtime agar langsung me-refresh list mahasiswa di HP Dosen
                $hadirResponse[] = [
                    'id' => $mhs->id,
                    'detail_id' => $detail->id, 
                    'nama' => $mhs->name,
                    'nim' => $mhs->nomor_induk,
                    'status_validasi' => $detail->status_kehadiran,
                ];
            }
        }

        // Return array 'hadir' sesuai dengan ekspektasi fetch database di UI Dosen lu
        return response()->json([
            'status' => 'success',
            'message' => 'Data scan berhasil diupdate',
            'hadir' => $hadirResponse
        ], 200);
    }

    // =========================================================================
    // 3. DOSEN KLIK "TUTUP PRESENSI"
    // =========================================================================
    public function tutupSesi(Request $request)
    {
        $request->validate(['sesi_id' => 'required|exists:sesi_presensis,id']);

        $sesi = SesiPresensi::findOrFail($request->sesi_id);
        $sesi->update([
            'status' => 'selesai',
            'waktu_tutup' => Carbon::now()
        ]);

        // ROMBAK UTAMA 3: Otomatisasi Alpa HANYA untuk mahasiswa KRS yang mangkir / tidak terdeteksi radar sama sekali.
        // MAHASISWA YANG UDAH TERTANGKAP RADAR (STATUSNYA UDAH HADIR), JANGAN DITIMPA LAGI!
        $krsList = Krs::where('jadwal_id', $sesi->jadwal_id)->get();
        foreach ($krsList as $krs) {
            DetailPresensi::firstOrCreate(
                [
                    'sesi_presensi_id' => $sesi->id,
                    'mahasiswa_id' => $krs->mahasiswa_id
                ],
                [
                    'status_kehadiran' => 'alpa'
                ]
            );
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Sesi resmi ditutup. Siap untuk tahap validasi dosen.'
        ], 200);
    }

    // =========================================================================
    // 4. DOSEN VALIDASI MANUAL (Klik Tombol Hadir/Alpa di UI)
    // =========================================================================
    public function validasiManualDosen(Request $request)
    {
        $request->validate([
            'detail_id' => 'required|exists:detail_presensis,id',
            'status_kehadiran' => 'required|in:hadir,alpa,pending'
        ]);

        $detail = DetailPresensi::findOrFail($request->detail_id);
        $detail->update([
            'status_kehadiran' => $request->status_kehadiran
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Status kehadiran berhasil divalidasi manual.'
        ], 200);
    }
}