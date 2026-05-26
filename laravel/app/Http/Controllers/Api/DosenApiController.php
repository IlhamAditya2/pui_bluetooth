<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Jadwal;
use App\Models\SesiPresensi;
use App\Models\DetailPresensi;
use App\Models\Krs;
use Illuminate\Support\Carbon;

class DosenApiController extends Controller
{
    // Melihat daftar jadwal mengajar milik dosen yang sedang login
   public function dashboard(Request $request)
    {
        try {
            $dosenId = $request->user()->id;

            // 1. Hitung Total Kelas
            $jadwals = Jadwal::where('dosen_id', $dosenId)->get();
            $totalKelas = $jadwals->count();
            $jadwalIds = $jadwals->pluck('id')->toArray();

            // 2. Hitung Total Mahasiswa Unik
            $totalMahasiswa = Krs::whereIn('jadwal_id', $jadwalIds)
                                 ->distinct('mahasiswa_id')
                                 ->count();

            // 3. Hitung Total Sesi Presensi yang pernah dibuka
            $totalSesi = 0;
            if (class_exists(SesiPresensi::class)) {
                $totalSesi = SesiPresensi::whereIn('jadwal_id', $jadwalIds)->count();
            }

            // 4. Hitung Kelas Hari Ini
            $hariIniIndo = $this->translateHari(Carbon::now()->format('l')); 
            $sesiHariIni = Jadwal::where('dosen_id', $dosenId)
                                 ->where('hari', $hariIniIndo)
                                 ->count();

            return response()->json([
                'status' => 'success',
                'data' => [
                    'total_kelas' => $totalKelas,
                    'total_mahasiswa' => $totalMahasiswa,
                    'total_sesi' => $totalSesi,
                    'sesi_hari_ini' => $sesiHariIni
                ]
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Terjadi kesalahan saat memuat dashboard!',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    // =========================================================================
    // 2. FUNGSI AMBIL LIST JADWAL MENGAJAR DOSEN
    // =========================================================================
    public function jadwalDosen(Request $request)
    {
        try {
            $dosenId = $request->user()->id;

            // Ambil jadwal khusus untuk dosen yang sedang login beserta relasi matkul
            $jadwal = Jadwal::with(['mataKuliah'])
                ->where('dosen_id', $dosenId)
                ->get()
                ->map(function ($j) {
                    return [
                        'id' => (int)$j->id,
                        'hari' => $j->hari,
                        'jam_mulai' => $j->jam_mulai,
                        'jam_selesai' => $j->jam_selesai,
                        'ruangan' => $j->ruangan,
                        'mata_kuliah' => $j->mataKuliah // Mapping ke snake_case biar dibaca React Native
                    ];
                });

            return response()->json([
                'status' => 'success',
                'data' => $jadwal
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Gagal mengambil data jadwal!',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    // Helper Translate Hari
    private function translateHari($englishDay)
    {
        $hari = [
            'Monday' => 'Senin',
            'Tuesday' => 'Selasa',
            'Wednesday' => 'Rabu',
            'Thursday' => 'Kamis',
            'Friday' => 'Jumat',
            'Saturday' => 'Sabtu',
            'Sunday' => 'Minggu'
        ];
        return $hari[$englishDay] ?? $englishDay;
    }


    // Melihat riwayat sesi presensi berdasarkan jadwal mata kuliah yang dipilih
    public function riwayatSesi($jadwal_id)
    {
        $sesis = SesiPresensi::where('jadwal_id', $jadwal_id)
            ->orderBy('tanggal', 'desc')
            ->get();
        
        return response()->json([
            'message' => 'Berhasil mengambil riwayat sesi presensi',
            'data' => $sesis
        ], 200);
    }

    // Menampilkan daftar mahasiswa yang terabsen di sesi tertentu (beserta durasinya)
    // Menampilkan daftar mahasiswa yang terabsen di sesi tertentu (beserta durasinya)
    public function detailSesi($sesi_id)
    {
        $sesi = SesiPresensi::with(['jadwal.mataKuliah'])->findOrFail($sesi_id);
        
        $detailPresensi = DetailPresensi::with('mahasiswa')
            ->where('sesi_presensi_id', $sesi_id)
            ->get();

        return response()->json([
            'message' => 'Berhasil mengambil detail presensi mahasiswa',
            'sesi' => $sesi,
            'data' => $detailPresensi // <--- UBAH JADI 'data' BIAR FRONTEND BISA BACA
        ], 200);
    }

    // Eksekusi tombol klik validasi manual (Hadir/Alpa)
    public function ubahStatusKehadiran(Request $request, $detail_id)
    {
        $request->validate([
            'status_kehadiran' => 'required|in:hadir,alpa,pending'
        ]);

        $detail = DetailPresensi::findOrFail($detail_id);
        $detail->update([
            'status_kehadiran' => $request->status_kehadiran
        ]);

        return response()->json([
            'message' => 'Status kehadiran berhasil diperbarui.',
            'data' => $detail
        ], 200);
    }
}