<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Krs extends Model
{
    protected $table = 'krs';
    protected $fillable = ['mahasiswa_id', 'jadwal_id'];

    public function mahasiswa() {
        return $this->belongsTo(User::class, 'mahasiswa_id');
    }

    public function jadwal() {
        return $this->belongsTo(Jadwal::class, 'jadwal_id');
    }
}
