<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DetailPresensi extends Model
{
    protected $table = 'detail_presensis';
    protected $fillable = [
        'sesi_presensi_id', 'mahasiswa_id', 'waktu_pertama_terdeteksi', 
        'waktu_terakhir_terdeteksi', 'total_durasi_menit', 'status_kehadiran'
    ];

    // Convert string datetime ke Carbon instance otomatis
    protected $casts = [
        'waktu_pertama_terdeteksi' => 'datetime',
        'waktu_terakhir_terdeteksi' => 'datetime',
    ];

    public function sesiPresensi() {
        return $this->belongsTo(SesiPresensi::class, 'sesi_presensi_id');
    }

    public function mahasiswa() {
        return $this->belongsTo(User::class, 'mahasiswa_id');
    }
}
