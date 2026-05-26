import React from 'react';
import { View, Text, TouchableOpacity, useColorScheme, StyleSheet, Alert, Platform } from 'react-native';
import { COLORS } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function MahasiswaPengaturanScreen() {
  const theme = useColorScheme() === 'dark' ? COLORS.dark : COLORS.light;
  const { logout, user } = useAuth(); // Ambil data profil dari brankas data utama

  const handleLogout = () => {
    Alert.alert('Konfirmasi Logout', 'Apakah Anda yakin ingin keluar dari aplikasi mahasiswa?', [
      { text: 'Batal', style: 'cancel' },
      { 
        text: 'Keluar', 
        style: 'destructive',
        onPress: () => {
          logout(); // 1. Hapus isi token dan data user dari memory penyimpanan
          router.replace('/'); // 2. Kembalikan paksa ke halaman login depan
        }
      }
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background, padding: 20 }}>
      <Text style={[styles.title, { color: theme.text }]}>Pengaturan Akun</Text>
      
      {/* 1. KARTU PROFIL UTAMA MAHASISWA */}
      <View style={[styles.profileCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        
        {/* Kotak Kiri (Avatar Mahasiswa) */}
        <View style={[styles.avatarBox, { backgroundColor: theme.primary + '20' }]}>
          <Ionicons name="person" size={32} color={theme.primary} />
        </View>

        {/* Info Tengah (Nama & NIM) */}
        <View style={styles.infoWrapper}>
          <Text style={[styles.profileName, { color: theme.text }]} numberOfLines={1}>
            {user?.name || 'Nama Tidak Tersedia'}
          </Text>
          <Text style={[styles.profileNip, { color: theme.textSecondary }]}>
            NIM: {user?.nomor_induk || '-'}
          </Text>
        </View>

        {/* Role Badge di Kanan */}
        <View style={[styles.roleBadge, { backgroundColor: theme.primary }]}>
          <Text style={[styles.roleText, { color: theme.onPrimary }]}>
            {user?.role?.toUpperCase() || 'MAHASISWA'}
          </Text>
        </View>

      </View>

      {/* 2. KARTU DETAIL EMAIL MAHASISWA */}
      <View style={[styles.emailCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons name="mail" size={24} color={theme.textSecondary} style={{ marginRight: 15 }} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.emailLabel, { color: theme.textSecondary }]}>Email Mahasiswa</Text>
          <Text style={[styles.emailValue, { color: theme.text }]} numberOfLines={1}>
            {user?.email || 'email@mahasiswa.com'}
          </Text>
        </View>
      </View>

      {/* 3. TOMBOL LOGOUT UTAMA */}
      <TouchableOpacity 
        style={[styles.btn, { backgroundColor: COLORS.light.danger }]} 
        onPress={handleLogout}
        activeOpacity={0.8}
      >
        <Ionicons name="log-out-outline" size={24} color="#FFF" style={{ marginRight: 10 }} />
        <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 16 }}>LOGOUT APLIKASI</Text>
      </TouchableOpacity>
      
    </View>
  );
}

const styles = StyleSheet.create({
  title: { 
    fontSize: 24, 
    fontWeight: 'bold', 
    marginTop: Platform.OS === 'ios' ? 50 : 30, 
    marginBottom: 25 
  },
  profileCard: { 
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16, 
    borderRadius: 16, 
    borderWidth: 1,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  avatarBox: {
    width: 60,
    height: 60,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoWrapper: {
    flex: 1,
    paddingHorizontal: 15,
  },
  profileName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  profileNip: {
    fontSize: 12,
    fontWeight: '600',
  },
  roleBadge: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  roleText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  emailCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 35,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  emailLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
  },
  emailValue: {
    fontSize: 14,
    fontWeight: '500',
  },
  btn: { 
    flexDirection: 'row',
    padding: 16, 
    borderRadius: 14, 
    alignItems: 'center',
    justifyContent: 'center',
  }
});