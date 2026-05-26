<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class AuthApiController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required'
        ]);

        $user = User::where('email', $request->email)->first();

        // Cek email dan password
        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json([
                'message' => 'Email atau password yang Anda masukkan salah.'
            ], 401);
        }

        // Buat Token API pakai Laravel Sanctum untuk semua role
        $token = $user->createToken('react-app-token')->plainTextToken;

        return response()->json([
            'message' => 'Login berhasil',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'bluetooth_id' => $user->bluetooth_id,
                'nomor_induk' => $user->nomor_induk
            ],
            'token' => $token
        ], 200);
    }

    public function logout(Request $request)
    {
        // Hapus token yang sedang digunakan
        $request->user()->currentAccessToken()->delete();
        
        return response()->json([
            'message' => 'Logout berhasil.'
        ], 200);
    }

    // Mahasiswa mendaftarkan/update Bluetooth ID perangkat mereka
    public function updateBluetooth(Request $request)
    {
        $request->validate([
            'bluetooth_id' => 'required|string|unique:users,bluetooth_id,' . $request->user()->id,
        ]);

        $user = User::find($request->user()->id);
        $user->update([
            'bluetooth_id' => $request->bluetooth_id
        ]);

        return response()->json([
            'message' => 'Perangkat Bluetooth berhasil didaftarkan.',
            'data' => $user
        ], 200);
    }
}