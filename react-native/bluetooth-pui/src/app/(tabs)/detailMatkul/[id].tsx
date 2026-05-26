import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, Text, StyleSheet, useColorScheme, TouchableOpacity, 
  TextInput, ScrollView, ActivityIndicator, Alert, Platform 
} from 'react-native';
import { useLocalSearchParams, router, useFocusEffect } from 'expo-router'; // FIX: Ditambahkan useFocusEffect
import { Ionicons } from '@expo/vector-icons';
import { apiService } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { COLORS } from '../../../constants/theme';

export default function DetailMatkulScreen() {
  const theme = useColorScheme() === 'dark' ? COLORS.dark : COLORS.light;
  const { id } = useLocalSearchParams(); // Ambil ID Mata Kuliah dinamis dari URL
  const { token } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const [formMatkul, setFormMatkul] = useState({
    kode_matkul: '',
    nama_matkul: '',
    sks: ''
  });

  // === FIX LIFE-CYCLE: Paksa ambil data segar setiap kali halaman dibuka ===
  useFocusEffect(
    useCallback(() => {
      loadDetailMatkul();
    }, [id]) // Otomatis refresh jika admin kembali dan klik ID matkul lain
  );

  const loadDetailMatkul = async () => {
    setIsLoading(true);
    // Jalur endpoint detail matkul lu di Laravel
    const res = await apiService.request(`/admin/matkul/detail/${id}`, 'GET', null, token!);
    if (res.ok) {
      setFormMatkul({
        kode_matkul: res.data.kode_matkul || '',
        nama_matkul: res.data.nama_matkul || '',
        sks: String(res.data.sks || '')
      });
    } else {
      Alert.alert('Gagal', 'Gagal mengambil detail data mata kuliah');
    }
    setIsLoading(false);
  };

  const handleUpdateMatkul = async () => {
    if (!formMatkul.kode_matkul || !formMatkul.nama_matkul || !formMatkul.sks) {
      Alert.alert('Gagal', 'Semua bidang wajib diisi!');
      return;
    }
    setIsLoading(true);
    const res = await apiService.request(`/admin/matkul/${id}`, 'PUT', formMatkul, token!);
    setIsLoading(false);
    if (res.ok) {
      Alert.alert('Sukses', 'Data Mata Kuliah Berhasil Diperbarui!');
    } else {
      Alert.alert('Gagal', 'Gagal memperbarui data mata kuliah');
    }
  };

  const handleHapusMatkul = async () => {
    Alert.alert('Hapus Mata Kuliah', 'Yakin ingin menghapus mata kuliah ini dari master data?', [
      { text: 'Batal' },
      { text: 'Hapus', style: 'destructive', onPress: async () => {
        const res = await apiService.request(`/admin/matkul/${id}`, 'DELETE', null, token!);
        if (res.ok) {
          router.back();
        }
      }}
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={[styles.topBar, { backgroundColor: theme.primary }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Manajemen Mata Kuliah</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
        {isLoading ? (
          <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 40 }} />
        ) : (
          <View style={[styles.boxCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.boxTitle, { color: theme.text }]}>Detail & Ubah Mata Kuliah</Text>
            
            <Text style={[styles.label, { color: theme.text }]}>Kode Mata Kuliah</Text>
            <TextInput value={formMatkul.kode_matkul} onChangeText={(t) => setFormMatkul({...formMatkul, kode_matkul: t})} placeholder="Contoh: IF101" placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />
            
            <Text style={[styles.label, { color: theme.text }]}>Nama Mata Kuliah</Text>
            <TextInput value={formMatkul.nama_matkul} onChangeText={(t) => setFormMatkul({...formMatkul, nama_matkul: t})} placeholder="Nama Matkul" placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />
            
            <Text style={[styles.label, { color: theme.text }]}>Bobot SKS</Text>
            <TextInput value={formMatkul.sks} onChangeText={(t) => setFormMatkul({...formMatkul, sks: t})} placeholder="Jumlah SKS" keyboardType="numeric" placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />
            
            <TouchableOpacity style={[styles.btnSave, { backgroundColor: theme.primary }]} onPress={handleUpdateMatkul}>
              <Text style={styles.btnText}>SIMPAN PERUBAHAN</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={[styles.btnDelete, { marginTop: 10 }]} onPress={handleHapusMatkul}>
              <Text style={styles.btnText}>HAPUS MATA KULIAH</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { paddingTop: Platform.OS === 'ios' ? 50 : 35, paddingBottom: 15, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' },
  backBtn: { padding: 4, marginRight: 10 },
  topBarTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFF' },
  boxCard: { padding: 16, borderRadius: 16, borderWidth: 1 },
  boxTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 20 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6, marginLeft: 2 },
  input: { padding: 14, borderRadius: 10, marginBottom: 16, borderWidth: 1, borderColor: 'transparent' },
  btnSave: { padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  btnDelete: { padding: 15, borderRadius: 10, alignItems: 'center', backgroundColor: '#e74c3c' },
  btnText: { color: '#FFF', fontWeight: 'bold' }
});