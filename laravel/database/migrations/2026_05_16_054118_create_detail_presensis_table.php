<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('detail_presensis', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sesi_presensi_id')->constrained('sesi_presensis')->onDelete('cascade');
            $table->foreignId('mahasiswa_id')->constrained('users')->onDelete('cascade');
            $table->dateTime('waktu_pertama_terdeteksi')->nullable();
            $table->dateTime('waktu_terakhir_terdeteksi')->nullable();
            $table->integer('total_durasi_menit')->default(0);
            $table->enum('status_kehadiran', ['pending', 'hadir', 'alpa'])->default('pending');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('detail_presensis');
    }
};