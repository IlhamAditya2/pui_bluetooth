<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        // 1. Akun Admin (Format NIP Pegawai Negeri/Kampus: TahunLahir-Bulan-TahunMasuk-JK-Urutan)
        User::create([
            'name' => 'Sutejo Kusumo, S.Kom., M.T.',
            'email' => 'admin@kampus.ac.id',
            'password' => Hash::make('password123'),
            'role' => 'admin',
            'nomor_induk' => '198507232010121002', 
        ]);
    }
}