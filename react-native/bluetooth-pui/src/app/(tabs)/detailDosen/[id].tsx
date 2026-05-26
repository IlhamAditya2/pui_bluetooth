import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, Text, StyleSheet, useColorScheme, TouchableOpacity, 
  TextInput, ScrollView, ActivityIndicator, Alert, Platform, Modal
} from 'react-native';
import { useLocalSearchParams, router, useFocusEffect } from 'expo-router'; // FIX: Tambah useFocusEffect
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../../constants/theme';
import { apiService } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';

export default function DetailDosenScreen() {
  const theme = useColorScheme() === 'dark' ? COLORS.dark : COLORS.light;
  const { id } = useLocalSearchParams(); // Ambil ID Dosen dinamis dari URL
  const { token } = useAuth();

  const [activeSubTab, setActiveSubTab] = useState('akun');
  const [isLoading, setIsLoading] = useState(false);

  // State Data dari DB
  const [formAkun, setFormAkun] = useState({ name: '', email: '', nomor_induk: '' });
  const [listJadwal, setListJadwal] = useState<any[]>([]);
  const [listMahasiswa, setListMahasiswa] = useState<any[]>([]);
  const [masterMatkul, setMasterMatkul] = useState<any[]>([]); // Untuk Dropdown

  // State Form Jadwal Baru
  const [formJadwal, setFormJadwal] = useState({ matkul_id: '', nama_matkul_pilihan: 'Pilih Mata Kuliah...', hari: '', jam_mulai: '', jam_selesai: '', ruangan: '' });
  const [isMatkulModalOpen, setIsMatkulModalOpen] = useState(false);

  // === FIX UTAMA: Paksa refresh data SETIAP KALI layar ini di-fokuskan/dibuka ===
  useFocusEffect(
    useCallback(() => {
      loadDataDosen();
      if (activeSubTab === 'jadwal') {
        loadMasterMatkul();
      }
    }, [id, activeSubTab]) // Jika ID ganti atau Tab ganti, otomatis tarik data baru murni dari DB!
  );

  const loadDataDosen = async () => {
    setIsLoading(true);
    const res = await apiService.request(`/admin/users/detail/${id}`, 'GET', null, token!);
    if (res.ok) {
      setFormAkun({
        name: res.data.user?.name || '',
        email: res.data.user?.email || '',
        nomor_induk: res.data.user?.nomor_induk || ''
      });
      setListJadwal(res.data.jadwal || []);
      setListMahasiswa(res.data.mahasiswa || []);
    } else {
      Alert.alert('Gagal', 'Gagal mengambil detail data dosen dari database');
    }
    setIsLoading(false);
  };

  const loadMasterMatkul = async () => {
    const res = await apiService.request('/admin/matkul', 'GET', null, token!);
    if (res.ok) {
      setMasterMatkul(res.data.data || res.data || []);
    }
  };

  const handleUpdateAkun = async () => {
    setIsLoading(true);
    const res = await apiService.request(`/admin/users/${id}`, 'PUT', formAkun, token!);
    setIsLoading(false);
    if (res.ok) Alert.alert('Sukses', 'Data Akun Dosen Berhasil Diperbarui!');
  };

  const handleHapusDosen = async () => {
    Alert.alert('Hapus Akun', 'Yakin ingin menghapus dosen ini?', [
      { text: 'Batal' },
      { text: 'Hapus', style: 'destructive', onPress: async () => {
        const res = await apiService.request(`/admin/users/${id}`, 'DELETE', null, token!);
        if (res.ok) router.back();
      }}
    ]);
  };

  const handleTambahJadwal = async () => {
    if (!formJadwal.matkul_id || !formJadwal.hari || !formJadwal.jam_mulai || !formJadwal.jam_selesai) {
      Alert.alert('Gagal', 'Mata kuliah, hari, dan jam mengajar wajib diisi!');
      return;
    }
    setIsLoading(true);
    const res = await apiService.request('/admin/jadwal', 'POST', { 
      dosen_id: id,
      mata_kuliah_id: formJadwal.matkul_id,
      hari: formJadwal.hari,
      jam_mulai: formJadwal.jam_mulai,
      jam_selesai: formJadwal.jam_selesai,
      ruangan: formJadwal.ruangan
    }, token!);
    setIsLoading(false);
    
    if (res.ok) {
      Alert.alert('Sukses', 'Jadwal Mengajar baru berhasil ditambahkan!');
      setFormJadwal({ matkul_id: '', nama_matkul_pilihan: 'Pilih Mata Kuliah...', hari: '', jam_mulai: '', jam_selesai: '', ruangan: '' });
      loadDataDosen();
    }
  };

  const handleHapusJadwal = async (jadwalId: number) => {
    Alert.alert('Hapus Jadwal', 'Yakin ingin menghapus jadwal ini?', [
      { text: 'Batal' },
      { text: 'Hapus', style: 'destructive', onPress: async () => {
        const res = await apiService.request(`/admin/jadwal/${jadwalId}`, 'DELETE', null, token!);
        if (res.ok) loadDataDosen();
      }}
    ]);
  };

  const viewAkun = () => (
    <View style={[styles.boxCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.boxTitle, { color: theme.text }]}>Edit Profil Akun</Text>
      <TextInput value={formAkun.name} onChangeText={(t) => setFormAkun({...formAkun, name: t})} placeholder="Nama Dosen" placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />
      <TextInput value={formAkun.email} onChangeText={(t) => setFormAkun({...formAkun, email: t})} placeholder="Email" placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />
      <TextInput value={formAkun.nomor_induk} onChangeText={(t) => setFormAkun({...formAkun, nomor_induk: t})} placeholder="NIDN" placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />
      
      <TouchableOpacity style={[styles.btnSave, { backgroundColor: theme.primary }]} onPress={handleUpdateAkun}>
        <Text style={styles.btnText}>UPDATE PROFIL</Text>
      </TouchableOpacity>
      <TouchableOpacity style={[styles.btnDelete, { marginTop: 10 }]} onPress={handleHapusDosen}>
        <Text style={styles.btnText}>HAPUS AKUN DOSEN</Text>
      </TouchableOpacity>
    </View>
  );

  const viewJadwal = () => (
    <View>
      {/* Form Input Jadwal Baru */}
      <View style={[styles.boxCard, { backgroundColor: theme.surface, borderColor: theme.border, marginBottom: 20 }]}>
        <Text style={[styles.boxTitle, { color: theme.text }]}>Tambah Jadwal Mengajar</Text>
        
        <Text style={[styles.label, { color: theme.text }]}>Mata Kuliah</Text>
        <TouchableOpacity 
          style={[styles.dropdownTrigger, { backgroundColor: theme.background, borderColor: theme.border }]}
          onPress={() => setIsMatkulModalOpen(true)}
        >
          <Text style={{ color: formJadwal.matkul_id ? theme.text : theme.textSecondary }}>{formJadwal.nama_matkul_pilihan}</Text>
          <Ionicons name="chevron-down" size={18} color={theme.textSecondary} />
        </TouchableOpacity>

        <Text style={[styles.label, { color: theme.text, marginTop: 10 }]}>Hari Mengajar</Text>
        <TextInput value={formJadwal.hari} onChangeText={(t) => setFormJadwal({...formJadwal, hari: t})} placeholder="Contoh: Senin" placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />
        
        <Text style={[styles.label, { color: theme.text }]}>Jam Kuliah</Text>
        <View style={styles.row}>
          <TextInput value={formJadwal.jam_mulai} onChangeText={(t) => setFormJadwal({...formJadwal, jam_mulai: t})} placeholder="Mulai (08:00)" placeholderTextColor={theme.textSecondary} style={[styles.input, styles.halfInput, { backgroundColor: theme.background, color: theme.text }]} />
          <TextInput value={formJadwal.jam_selesai} onChangeText={(t) => setFormJadwal({...formJadwal, jam_selesai: t})} placeholder="Selesai (10:30)" placeholderTextColor={theme.textSecondary} style={[styles.input, styles.halfInput, { backgroundColor: theme.background, color: theme.text }]} />
        </View>

        <Text style={[styles.label, { color: theme.text }]}>Ruangan Kelas</Text>
        <TextInput value={formJadwal.ruangan} onChangeText={(t) => setFormJadwal({...formJadwal, ruangan: t})} placeholder="Ruangan (Misal: R.302)" placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />
        
        <TouchableOpacity style={[styles.btnSave, { backgroundColor: '#2ecc71' }]} onPress={handleTambahJadwal}>
          <Text style={styles.btnText}>PLOT JADWAL BARU</Text>
        </TouchableOpacity>
      </View>

      {/* List Jadwal Aktif */}
      <Text style={[styles.sectionHeader, { color: theme.text }]}>Jadwal Mengajar Aktif</Text>
      {listJadwal.map((j, index) => (
        <View key={`jadwal-${j.id}-${index}`} style={[styles.listCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={[styles.idBadge, { backgroundColor: theme.primary }]}>
            <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 11 }}>ID: {j.id}</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={[styles.itemMain, { color: theme.text }]}>{j.mata_kuliah?.nama_matkul || 'Mata Kuliah'}</Text>
            <Text style={{ color: theme.textSecondary, fontSize: 13 }}>{j.hari}, {j.jam_mulai} - {j.jam_selesai} ({j.ruangan || '-'})</Text>
          </View>
          <TouchableOpacity onPress={() => handleHapusJadwal(j.id)}>
            <Ionicons name="trash-outline" size={22} color={COLORS.light.danger} />
          </TouchableOpacity>
        </View>
      ))}

      {/* MODAL POPUP DROPDOWN MATKUL */}
      <Modal visible={isMatkulModalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Pilih Mata Kuliah</Text>
            <ScrollView style={{ maxHeight: 300 }}>
              {masterMatkul.map((m) => (
                <TouchableOpacity 
                  key={m.id} 
                  style={[styles.modalItem, { borderBottomColor: theme.border }]}
                  onPress={() => {
                    setFormJadwal({ ...formJadwal, matkul_id: m.id, nama_matkul_pilihan: m.nama_matkul });
                    setIsMatkulModalOpen(false);
                  }}
                >
                  <Text style={{ color: theme.text, fontWeight: '500' }}>{m.nama_matkul} ({m.kode_matkul})</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setIsMatkulModalOpen(false)}>
              <Text style={{ color: '#FFF', fontWeight: 'bold' }}>BATAL</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );

  const viewMahasiswa = () => (
    <View>
      <Text style={[styles.sectionHeader, { color: theme.text }]}>Daftar Mahasiswa di Kelas Dosen Ini</Text>
      {listMahasiswa.map((m, index) => (
        <View key={index} style={[styles.listCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Ionicons name="person-circle" size={32} color={theme.primary} style={{ marginRight: 12 }} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.itemMain, { color: theme.text }]}>{m.mahasiswa?.name || 'Nama Mahasiswa'}</Text>
            <Text style={{ color: theme.textSecondary, fontSize: 12 }}>NIM: {m.mahasiswa?.nomor_induk} • Kelas: {m.jadwal?.mata_kuliah?.nama_matkul || 'Mata Kuliah'}</Text>
          </View>
        </View>
      ))}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={[styles.topBar, { backgroundColor: theme.primary }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Manajemen Dosen</Text>
      </View>

      <View style={[styles.subTabContainer, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        {['akun', 'jadwal', 'mahasiswa'].map((tab) => (
          <TouchableOpacity key={tab} style={[styles.subTabButton, activeSubTab === tab && { borderBottomColor: theme.primary, borderBottomWidth: 3 }]} onPress={() => setActiveSubTab(tab)}>
            <Text style={[styles.subTabText, { color: activeSubTab === tab ? theme.primary : theme.textSecondary }]}>{tab.toUpperCase()}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {isLoading ? <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 40 }} /> : (
          <>
            {activeSubTab === 'akun' && viewAkun()}
            {activeSubTab === 'jadwal' && viewJadwal()}
            {activeSubTab === 'mahasiswa' && viewMahasiswa()}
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
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  halfInput: { width: '48%' },
  btnSave: { padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 5 },
  btnDelete: { padding: 15, borderRadius: 10, alignItems: 'center', backgroundColor: '#e74c3c' },
  btnText: { color: '#FFF', fontWeight: 'bold' },
  sectionHeader: { fontSize: 15, fontWeight: 'bold', marginBottom: 12, marginLeft: 4 },
  listCard: { flexDirection: 'row', padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 10, alignItems: 'center' },
  idBadge: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, alignItems: 'center' },
  itemMain: { fontSize: 14, fontWeight: 'bold', marginBottom: 2 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { padding: 20, borderRadius: 20 },
  modalTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
  modalItem: { paddingVertical: 14, borderBottomWidth: 1 },
  modalCloseBtn: { padding: 14, backgroundColor: '#e74c3c', borderRadius: 10, alignItems: 'center', marginTop: 15 }
});