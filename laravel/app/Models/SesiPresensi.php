<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SesiPresensi extends Model
{
    protected $table = 'sesi_presensis';
    protected $fillable = ['jadwal_id', 'tanggal', 'waktu_buka', 'waktu_tutup', 'status'];

    public function jadwal() {
        return $this->belongsTo(Jadwal::class, 'jadwal_id');
    }

    public function detailPresensis() {
        return $this->hasMany(DetailPresensi::class, 'sesi_presensi_id');
    }
}
