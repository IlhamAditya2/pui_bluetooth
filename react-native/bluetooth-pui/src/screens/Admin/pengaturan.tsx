import React from 'react';
import { View, Text, TouchableOpacity, useColorScheme, StyleSheet, Alert, Platform } from 'react-native';
import { COLORS, FONTS } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function AdminPengaturanScreen() {
  const theme = useColorScheme() === 'dark' ? COLORS.dark : COLORS.light;
  const { logout, user } = useAuth(); // Data dinamis dari context (Brankas)

  const handleLogout = () => {
    Alert.alert('Konfirmasi Logout', 'Apakah Anda yakin ingin keluar dari sistem?', [
      { text: 'Batal', style: 'cancel' },
      { 
        text: 'Keluar', 
        style: 'destructive',
        onPress: () => {
          logout(); // 1. Hapus isi brankas
          router.replace('/'); // 2. Tendang paksa ke layar depan (index.tsx)
        }
      }
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background, padding: 20 }}>
      <Text style={[styles.title, { color: theme.text }]}>Pengaturan Sistem</Text>
      
      {/* 1. KARTU PROFIL UTAMA */}
      <View style={[styles.profileCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        
        {/* Kotak Kiri (Avatar) */}
        <View style={[styles.avatarBox, { backgroundColor: theme.primary + '20' }]}>
          <Ionicons name="person" size={36} color={theme.primary} />
        </View>

        {/* Info Tengah (Nama & NIP) */}
        <View style={styles.infoWrapper}>
          <Text style={[styles.profileName, { color: theme.text }]} numberOfLines={1}>
            {user?.name || 'Nama Tidak Tersedia'}
          </Text>
          <Text style={[styles.profileNip, { color: theme.textSecondary }]}>
            {user?.nomor_induk || 'NIP/NIDN Kosong'}
          </Text>
        </View>

        {/* Role di Kanan */}
        <View style={[styles.roleBadge, { backgroundColor: theme.primary }]}>
          <Text style={[styles.roleText, { color: theme.onPrimary }]}>
            {user?.role?.toUpperCase() || 'USER'}
          </Text>
        </View>

      </View>

      {/* 2. KOTAK KHUSUS EMAIL DI BAWAHNYA */}
      <View style={[styles.emailCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons name="mail" size={24} color={theme.textSecondary} style={{ marginRight: 15 }} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.emailLabel, { color: theme.textSecondary }]}>Email Terdaftar</Text>
          <Text style={[styles.emailValue, { color: theme.text }]} numberOfLines={1}>
            {user?.email || 'email@tidaktersedia.com'}
          </Text>
        </View>
      </View>

      {/* 3. TOMBOL LOGOUT */}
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
  
  // Style Kartu Profil (Atas)
  profileCard: { 
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16, 
    borderRadius: 16, 
    borderWidth: 1,
    marginBottom: 15,
    // Efek shadow ringan biar kelihatan premium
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
    fontWeight: '500',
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

  // Style Kartu Email (Tengah)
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

  // Style Tombol Logout (Bawah)
  btn: { 
    flexDirection: 'row',
    padding: 16, 
    borderRadius: 14, 
    alignItems: 'center',
    justifyContent: 'center',
  }
});