import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, Text, StyleSheet, useColorScheme, TouchableOpacity, 
  TextInput, ScrollView, ActivityIndicator, Alert, Platform, Modal
} from 'react-native';
import { useLocalSearchParams, router, useFocusEffect } from 'expo-router'; // FIX: Ditambahkan useFocusEffect
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../../constants/theme';
import { apiService } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';

export default function DetailMhsScreen() {
  const theme = useColorScheme() === 'dark' ? COLORS.dark : COLORS.light;
  const { id } = useLocalSearchParams(); // Ambil ID Mahasiswa dinamis dari URL
  const { token } = useAuth();

  const [activeSubTab, setActiveSubTab] = useState('akun');
  const [isLoading, setIsLoading] = useState(false);

  const [formAkun, setFormAkun] = useState({ name: '', email: '', nomor_induk: '' });
  const [listKrs, setListKrs] = useState<any[]>([]);
  
  // State Dropdown Master Jadwal Kelas Aktif
  const [masterJadwal, setMasterJadwal] = useState<any[]>([]);
  const [pilihanJadwal, setPilihanJadwal] = useState({ id: '', label: 'Pilih Kelas Jadwal Mengajar...' });
  const [isJadwalModalOpen, setIsJadwalModalOpen] = useState(false);

  // === FIX LIFE-CYCLE: Paksa tarik data baru setiap kali halaman ini muncul di depan layar ===
  useFocusEffect(
    useCallback(() => {
      loadDataMahasiswa();
      if (activeSubTab === 'krs') {
        loadMasterJadwalDosen();
      }
    }, [id, activeSubTab]) // Menjamin data disegarkan total jika ID ganti atau Tab pindah
  );

  const loadDataMahasiswa = async () => {
    setIsLoading(true);
    const res = await apiService.request(`/admin/users/detail/${id}`, 'GET', null, token!);
    if (res.ok) {
      setFormAkun({
        name: res.data.user?.name || '',
        email: res.data.user?.email || '',
        nomor_induk: res.data.user?.nomor_induk || ''
      });
      setListKrs(res.data.krs || []);
    }
    setIsLoading(false);
  };

  const loadMasterJadwalDosen = async () => {
    const res = await apiService.request('/admin/jadwal', 'GET', null, token!);
    if (res.ok) {
      setMasterJadwal(res.data.data || res.data || []);
    }
  };

  const handleUpdateAkun = async () => {
    setIsLoading(true);
    const res = await apiService.request(`/admin/users/${id}`, 'PUT', formAkun, token!);
    setIsLoading(false);
    if (res.ok) Alert.alert('Sukses', 'Data Profil Mahasiswa Berhasil Diperbarui!');
  };

  const handleHapusMhs = async () => {
    Alert.alert('Hapus Akun', 'Yakin ingin menghapus mahasiswa ini?', [
      { text: 'Batal' },
      { text: 'Hapus', style: 'destructive', onPress: async () => {
        const res = await apiService.request(`/admin/users/${id}`, 'DELETE', null, token!);
        if (res.ok) router.back();
      }}
    ]);
  };

  const handleTambahKrs = async () => {
    if (!pilihanJadwal.id) {
      Alert.alert('Gagal', 'Silakan pilih kelas jadwal mengajar dulu bosku!');
      return;
    }
    setIsLoading(true);
    const res = await apiService.request('/admin/krs', 'POST', { mahasiswa_id: id, jadwal_id: pilihanJadwal.id }, token!);
    setIsLoading(false);
    
    if (res.ok) {
      Alert.alert('Sukses', 'Mata kuliah berhasil dimasukkan ke KRS Mahasiswa!');
      setPilihanJadwal({ id: '', label: 'Pilih Kelas Jadwal Mengajar...' });
      loadDataMahasiswa();
    } else {
      Alert.alert('Gagal', 'Gagal menambahkan KRS.');
    }
  };

  const handleDropKrs = async (krsId: number) => {
    Alert.alert('Batalkan Matkul', 'Yakin ingin menghapus matkul ini dari KRS mahasiswa?', [
      { text: 'Batal' },
      { text: 'Drop Matkul', style: 'destructive', onPress: async () => {
        const res = await apiService.request(`/admin/krs/${krsId}`, 'DELETE', null, token!);
        if (res.ok) loadDataMahasiswa();
      }}
    ]);
  };

  const viewAkun = () => (
    <View style={[styles.boxCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.boxTitle, { color: theme.text }]}>Edit Profil Akun</Text>
      <TextInput value={formAkun.name} onChangeText={(t) => setFormAkun({...formAkun, name: t})} placeholder="Nama Mahasiswa" placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />
      <TextInput value={formAkun.email} onChangeText={(t) => setFormAkun({...formAkun, email: t})} placeholder="Email" placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />
      <TextInput value={formAkun.nomor_induk} onChangeText={(t) => setFormAkun({...formAkun, nomor_induk: t})} placeholder="NIM" placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />
      
      <TouchableOpacity style={[styles.btnSave, { backgroundColor: theme.primary }]} onPress={handleUpdateAkun}>
        <Text style={styles.btnText}>UPDATE PROFIL</Text>
      </TouchableOpacity>
      <TouchableOpacity style={[styles.btnDelete, { marginTop: 10 }]} onPress={handleHapusMhs}>
        <Text style={styles.btnText}>HAPUS AKUN MAHASISWA</Text>
      </TouchableOpacity>
    </View>
  );

  const viewKrs = () => (
    <View>
      {/* Form Tambah KRS Menggunakan JALUR DROPDOWN */}
      <View style={[styles.boxCard, { backgroundColor: theme.surface, borderColor: theme.border, marginBottom: 20 }]}>
        <Text style={[styles.boxTitle, { color: theme.text }]}>Pengisian KRS Baru</Text>
        
        <Text style={[styles.label, { color: theme.text }]}>Pilih Kelas Jadwal Aktif</Text>
        <TouchableOpacity 
          style={[styles.dropdownTrigger, { backgroundColor: theme.background, borderColor: theme.border }]}
          onPress={() => setIsJadwalModalOpen(true)}
        >
          <Text style={{ color: pilihanJadwal.id ? theme.text : theme.textSecondary, flex: 1 }} numberOfLines={1}>{pilihanJadwal.label}</Text>
          <Ionicons name="chevron-down" size={18} color={theme.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity style={[styles.btnSave, { backgroundColor: '#2ecc71', marginTop: 10 }]} onPress={handleTambahKrs}>
          <Text style={styles.btnText}>MASUKKAN KE KRS</Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.sectionHeader, { color: theme.text }]}>Mata Kuliah Terdaftar di KRS</Text>
      {listKrs.length === 0 ? (
        <Text style={{ textAlign: 'center', color: theme.textSecondary, marginTop: 10 }}>KRS Mahasiswa ini masih kosong</Text>
      ) : (
        listKrs.map((k) => (
          <View key={k.id} style={[styles.listCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.itemMain, { color: theme.text }]}>{k.jadwal?.mata_kuliah?.nama_matkul || k.jadwal?.mata_kuliah?.nama_matkul || 'Matkul'}</Text>
              <Text style={{ color: theme.textSecondary, fontSize: 12, marginBottom: 2 }}>Dosen: {k.jadwal?.dosen?.name || '-'}</Text>
              <Text style={{ color: theme.primary, fontSize: 11, fontWeight: 'bold' }}>Jadwal ID: {k.jadwal_id} • {k.jadwal?.hari}, {k.jadwal?.jam_mulai} - {k.jadwal?.jam_selesai}</Text>
            </View>
            <TouchableOpacity onPress={() => handleDropKrs(k.id)}>
              <Ionicons name="close-circle-outline" size={24} color={COLORS.light.danger} />
            </TouchableOpacity>
          </View>
        ))
      )}

      {/* MODAL DROPDOWN SELECTION JADWAL KELAS */}
      <Modal visible={isJadwalModalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Pilih Kelas Jadwal Mengajar</Text>
            <ScrollView style={{ maxHeight: 350 }}>
              {masterJadwal.map((j) => {
                const namaMatkul = j.mata_kuliah?.nama_matkul || j.mata_kuliah?.nama_matkul || 'Matkul';
                const namaDosen = j.dosen?.name || 'Dosen';
                const labelKelas = `[ID:${j.id}] ${namaMatkul} - ${namaDosen} (${j.hari}, ${j.jam_mulai})`;
                
                return (
                  <TouchableOpacity 
                    key={j.id} 
                    style={[styles.modalItem, { borderBottomColor: theme.border }]}
                    onPress={() => {
                      setPilihanJadwal({ id: j.id, label: labelKelas });
                      setIsJadwalModalOpen(false);
                    }}
                  >
                    <Text style={{ color: theme.text, fontSize: 13, fontWeight: '500' }}>{labelKelas}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setIsJadwalModalOpen(false)}>
              <Text style={{ color: '#FFF', fontWeight: 'bold' }}>BATAL</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={[styles.topBar, { backgroundColor: theme.primary }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Manajemen Mahasiswa</Text>
      </View>

      <View style={[styles.subTabContainer, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <TouchableOpacity style={[styles.subTabButton, activeSubTab === 'akun' && { borderBottomColor: theme.primary, borderBottomWidth: 3 }]} onPress={() => setActiveSubTab('akun')}>
          <Text style={[styles.subTabText, { color: activeSubTab === 'akun' ? theme.primary : theme.textSecondary }]}>AKUN PROFIL</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.subTabButton, activeSubTab === 'krs' && { borderBottomColor: theme.primary, borderBottomWidth: 3 }]} onPress={() => setActiveSubTab('krs')}>
          <Text style={[styles.subTabText, { color: activeSubTab === 'krs' ? theme.primary : theme.textSecondary }]}>KRS & LIST MATKUL</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {isLoading ? <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 40 }} /> : (
          <>
            {activeSubTab === 'akun' && viewAkun()}
            {activeSubTab === 'krs' && viewKrs()}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { paddingTop: Platform.OS === 'ios' ? 50 : 35, paddingBottom: 15, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' },
  backBtn: { padding: 4, marginRight: 10 },
  topBarTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFF' },
  subTabContainer: { flexDirection: 'row', borderBottomWidth: 1 },
  subTabButton: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  subTabText: { fontSize: 12, fontWeight: 'bold' },
  boxCard: { padding: 16, borderRadius: 16, borderWidth: 1 },
  boxTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 15 },
  label: { fontSize: 12, fontWeight: 'bold', marginBottom: 6, marginLeft: 2 },
  input: { padding: 14, borderRadius: 10, marginBottom: 12, borderWidth: 1, borderColor: 'transparent' },
  dropdownTrigger: { padding: 14, borderRadius: 10, borderWidth: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  btnSave: { padding: 15, borderRadius: 10, alignItems: 'center' },
  btnDelete: { padding: 15, borderRadius: 10, alignItems: 'center', backgroundColor: '#e74c3c' },
  btnText: { color: '#FFF', fontWeight: 'bold' },
  sectionHeader: { fontSize: 15, fontWeight: 'bold', marginBottom: 12, marginLeft: 4 },
  listCard: { flexDirection: 'row', padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 10, alignItems: 'center' },
  itemMain: { fontSize: 14, fontWeight: 'bold', marginBottom: 2 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { padding: 20, borderRadius: 20 },
  modalTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
  modalItem: { paddingVertical: 14, borderBottomWidth: 1 },
  modalCloseBtn: { padding: 14, backgroundColor: '#e74c3c', borderRadius: 10, alignItems: 'center', marginTop: 15 }
});