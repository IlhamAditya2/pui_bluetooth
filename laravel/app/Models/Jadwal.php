<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Jadwal extends Model
{
    protected $table = 'jadwals';
    protected $fillable = ['mata_kuliah_id', 'dosen_id', 'hari', 'jam_mulai', 'jam_selesai', 'ruangan'];

    public function mataKuliah() {
        return $this->belongsTo(MataKuliah::class, 'mata_kuliah_id');
    }

    public function dosen() {
        return $this->belongsTo(User::class, 'dosen_id');
    }

    public function sesiPresensi() {
        return $this->hasMany(SesiPresensi::class, 'jadwal_id');
    }

    public function krs() {
        return $this->hasMany(Krs::class, 'jadwal_id');
    }
}
