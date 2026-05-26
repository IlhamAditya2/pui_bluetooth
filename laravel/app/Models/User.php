<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    protected $fillable = [
        'name', 
        'email', 
        'password', 
        'role', 
        'nomor_induk', 
        'bluetooth_id'
    ];

    protected $hidden = [
        'password', 
        'remember_token',
    ];

    // Relasi Dosen ke Jadwal
    public function jadwalMengajar() {
        return $this->hasMany(Jadwal::class, 'dosen_id');
    }

    // Relasi Mahasiswa ke KRS
    public function krs() {
        return $this->hasMany(Krs::class, 'mahasiswa_id');
    }
}