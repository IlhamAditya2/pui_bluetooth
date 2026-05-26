<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use App\Models\MataKuliah;
use App\Models\Jadwal;
use App\Models\Krs;
use Illuminate\Support\Facades\Hash;

class AdminApiController extends Controller
{
    public function dashboard()
    {
        $totalDosen = User::where('role', 'dosen')->count();
        $totalMahasiswa = User::where('role', 'mahasiswa')->count();
        $totalMatkul = MataKuliah::count();
        
        return response()->json([
            'message' => 'Data dashboard admin berhasil diambil',
            'data' => [
                'total_dosen' => $totalDosen,
                'total_mahasiswa' => $totalMahasiswa,
                'total_matkul' => $totalMatkul
            ]
        ], 200);
    }

    // === CRUD DOSEN & MAHASISWA ===
    public function indexUser($role)
    {
        $users = User::where('role', $role)->get();
        return response()->json([
            'message' => 'Berhasil mengambil data ' . $role,
            'data' => $users
        ], 200);
    }

    public function storeUser(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:6',
            'role' => 'required|in:dosen,mahasiswa',
            'nomor_induk' => 'required|string|unique:users',
        ]);

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role' => $request->role,
            'nomor_induk' => $request->nomor_induk,
        ]);

        return response()->json([
            'message' => 'Data ' . $request->role . ' berhasil ditambahkan.',
            'data' => $user
        ], 201);
    }

    public function deleteUser($id)
    {
        $user = User::findOrFail($id);
        $user->delete();
        
        return response()->json([
            'message' => 'User berhasil dihapus.'
        ], 200);
    }

    // === CRUD MATA KULIAH ===
    public function indexMatkul()
    {
        $matkul = MataKuliah::all();
        return response()->json([
            'message' => 'Berhasil mengambil data mata kuliah',
            'data' => $matkul
        ], 200);
    }

    public function storeMatkul(Request $request)
    {
        $request->validate([
            'kode_matkul' => 'required|string|unique:mata_kuliahs',
            'nama_matkul' => 'required|string|max:255',
            'sks' => 'required|integer',
        ]);

        $matkul = MataKuliah::create($request->all());
        
        return response()->json([
            'message' => 'Mata kuliah berhasil ditambahkan.',
            'data' => $matkul
        ], 201);
    }

    // === CRUD JADWAL ===
    public function indexJadwal()
    {
        $jadwals = Jadwal::with(['mataKuliah', 'dosen'])->get();
        return response()->json([
            'message' => 'Berhasil mengambil data jadwal',
            'data' => $jadwals
        ], 200);
    }

    public function storeJadwal(Request $request)
    {
        $request->validate([
            'mata_kuliah_id' => 'required|exists:mata_kuliahs,id',
            'dosen_id' => 'required|exists:users,id',
            'hari' => 'required|string',
            'jam_mulai' => 'required',
            'jam_selesai' => 'required',
            'ruangan' => 'required|string',
        ]);

        $jadwal = Jadwal::create($request->all());
        
        return response()->json([
            'message' => 'Jadwal mengajar berhasil dibuat.',
            'data' => $jadwal
        ], 201);
    }

    // === PROSES INPUT KRS (Mahasiswa ambil Jadwal Kelas) ===
    public function indexKrs()
    {
        $krsData = Krs::with(['mahasiswa', 'jadwal.mataKuliah'])->get();
        return response()->json([
            'message' => 'Berhasil mengambil data KRS',
            'data' => $krsData
        ], 200);
    }

    public function storeKrs(Request $request)
    {
        $request->validate([
            'mahasiswa_id' => 'required|exists:users,id',
            'jadwal_id' => 'required|exists:jadwals,id',
        ]);

        $exists = Krs::where('mahasiswa_id', $request->mahasiswa_id)
                     ->where('jadwal_id', $request->jadwal_id)
                     ->exists();

        if ($exists) {
            return response()->json([
                'message' => 'Gagal: Mahasiswa sudah mengambil kelas ini.'
            ], 400);
        }

        $krs = Krs::create($request->all());
        
        return response()->json([
            'message' => 'KRS Mahasiswa berhasil disimpan.',
            'data' => $krs
        ], 201);
    }

   // FIX FINAL ABSOLUT: Mengamankan mapping key object agar terbaca sinkron di React Native
    public function detailDosen($id)
    {
        try {
            // 1. Cari user berdasarkan ID
            $user = \App\Models\User::findOrFail($id);

            // 2. KONDISI JIKA USER ADALAH DOSEN
            if ($user->role === 'dosen') {
                
                // Ambil data query jadwal mentah dari database dulu
                $jadwalRaw = \App\Models\Jadwal::with(['mataKuliah']) 
                    ->where('dosen_id', $id)
                    ->get();

                // AMANKAN DI SINI: Ambil semua ID jadwal murni untuk keperluan query KRS mahasiswa
                $jadwalIds = $jadwalRaw->pluck('id');

                // Baru kita mapping $jadwal agar strukturnya bersih dan ID-nya terkunci dengan aman
                $jadwal = $jadwalRaw->map(function ($j) {
                    return [
                        'id' => (int)$j->id, // Mengunci ID Jadwal asli (1, 2, dst)
                        'hari' => $j->hari,
                        'jam_mulai' => $j->jam_mulai,
                        'jam_selesai' => $j->jam_selesai,
                        'ruangan' => $j->ruangan,
                        'mata_kuliah' => $j->mataKuliah // FIX: Di-mapping ke snake_case agar pas ditangkap React Native!
                    ];
                });

                // Ambil daftar mahasiswa menggunakan array ID jadwal yang sudah kita amankan tadi
                $mahasiswa = \App\Models\Krs::with(['mahasiswa', 'jadwal.mataKuliah'])
                    ->whereIn('jadwal_id', $jadwalIds)
                    ->get()
                    ->map(function ($item) {
                        return [
                            'mahasiswa' => $item->mahasiswa,
                            'jadwal' => [
                                'id' => $item->jadwal_id,
                                'mata_kuliah' => $item->jadwal ? $item->jadwal->mataKuliah : null
                            ]
                        ];
                    });
                
                return response()->json([
                    'status' => 'success',
                    'user' => $user,
                    'jadwal' => $jadwal, // Menampilkan ID 1 dan ID 2 secara murni dan terpisah
                    'mahasiswa' => $mahasiswa
                ], 200);
            }

            // 3. KONDISI JIKA USER ADALAH MAHASISWA
            if ($user->role === 'mahasiswa') {
                $krs = \App\Models\Krs::with(['jadwal.mataKuliah', 'jadwal.dosen'])
                    ->where('mahasiswa_id', $id)
                    ->get();
                
                return response()->json([
                    'status' => 'success',
                    'user' => $user,
                    'krs' => $krs
                ], 200);
            }

            return response()->json(['message' => 'Role user tidak dikenali'], 400);

        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Terjadi kesalahan pada server!',
                'error_detail' => $e->getMessage()
            ], 500);
        }
    }

    // =========================================================================
    // 1. FUNGSI MENGAMBIL DETAIL MATA KULIAH BERDASARKAN ID
    // =========================================================================
    public function detailMatkul($id)
    {
        try {
            $matkul = \App\Models\MataKuliah::findOrFail($id);
            
            return response()->json($matkul, 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Mata kuliah tidak ditemukan!',
                'error' => $e->getMessage()
            ], 404);
        }
    }

    // =========================================================================
    // 2. FUNGSI UPDATE DATA MATA KULIAH (Menghubungkan Tombol Simpan Perubahan)
    // =========================================================================
    public function updateMatkul(Request $request, $id)
    {
        try {
            $matkul = \App\Models\MataKuliah::findOrFail($id);

            $request->validate([
                'kode_matkul' => 'required|string|unique:mata_kuliahs,kode_matkul,' . $id,
                'nama_matkul' => 'required|string|max:255',
                'sks' => 'required|integer',
            ]);

            $matkul->update($request->all());

            return response()->json([
                'status' => 'success',
                'message' => 'Mata kuliah berhasil diperbarui.',
                'data' => $matkul
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Gagal memperbarui mata kuliah!',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    // =========================================================================
    // 3. FUNGSI HAPUS DATA MATA KULIAH (Menghubungkan Tombol Hapus Mata Kuliah)
    // =========================================================================
    public function deleteMatkul($id)
    {
        try {
            $matkul = \App\Models\MataKuliah::findOrFail($id);
            
            // Opsional: Hapus otomatis semua jadwal yang menggunakan matkul ini agar database tidak crash/foreign key error
            \App\Models\Jadwal::where('mata_kuliah_id', $id)->delete();
            
            $matkul->delete();

            return response()->json([
                'status' => 'success',
                'message' => 'Mata kuliah berhasil dihapus.'
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Gagal menghapus mata kuliah!',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}