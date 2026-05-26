<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MataKuliah extends Model
{
    protected $table = 'mata_kuliahs';
    protected $fillable = ['kode_matkul', 'nama_matkul', 'sks'];

    public function jadwals() {
        return $this->hasMany(Jadwal::class, 'mata_kuliah_id');
    }
}
