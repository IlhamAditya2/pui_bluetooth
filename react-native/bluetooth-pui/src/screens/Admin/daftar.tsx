import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, Text, ScrollView, TouchableOpacity, 
  useColorScheme, StyleSheet, Platform, ActivityIndicator, Alert 
} from 'react-native';
import { COLORS } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { apiService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router'; // FIX: Tambah useLocalSearchParams & useFocusEffect

export default function AdminDaftarScreen() {
  const theme = useColorScheme() === 'dark' ? COLORS.dark : COLORS.light;
  const { token } = useAuth();
  
  // Ambil parameter tab dari URL jika diklik lewat shortcut dashboard
  const { tab } = useLocalSearchParams(); 

  // State tab aktif ('matkul', 'dosen', 'mahasiswa')
  const [activeTab, setActiveTab] = useState('matkul');
  const [isLoading, setIsLoading] = useState(false);

  // State menampung data riil dari database
  const [dataMatkul, setDataMatkul] = useState<any[]>([]);
  const [dataDosen, setDataDosen] = useState<any[]>([]);
  const [dataMahasiswa, setDataMahasiswa] = useState<any[]>([]);

  // === KUNCI UTAMA: Sinkronisasi Tab dari Shortcut Dashboard tiap kali halaman dibuka ===
  useFocusEffect(
    useCallback(() => {
      if (tab === 'dosen' || tab === 'mahasiswa' || tab === 'matkul') {
        setActiveTab(tab);
      }
    }, [tab])
  );

  // Ambil data setiap kali tab berubah secara dinamis
  useEffect(() => {
    fetchDataMaster();
  }, [activeTab]);

  const fetchDataMaster = async () => {
    setIsLoading(true);
    
    if (activeTab === 'matkul') {
      const res = await apiService.request('/admin/matkul', 'GET', null, token!);
      if (res.ok) {
        setDataMatkul(res.data.data || res.data || []);
      }
    } else if (activeTab === 'dosen') {
      const res = await apiService.request('/admin/users/dosen', 'GET', null, token!);
      if (res.ok) {
        setDataDosen(res.data.data || res.data || []);
      }
    } else if (activeTab === 'mahasiswa') {
      const res = await apiService.request('/admin/users/mahasiswa', 'GET', null, token!);
      if (res.ok) {
        setDataMahasiswa(res.data.data || res.data || []);
      }
    }
    setIsLoading(false);
  };

  // Fungsi aksi ketika tombol Detail diklik (TypeScript Safe)
  const handleBukaDetail = (item: any, tipe: string) => {
    if (tipe === 'matkul') {
      router.push({
        pathname: "/(tabs)/detailMatkul/[id]",
        params: { id: item.id }
      } as any);
    } else if (tipe === 'dosen') {
      router.push({
        pathname: "/(tabs)/detailDosen/[id]",
        params: { id: item.id }
      } as any);
    } else if (tipe === 'mahasiswa') {
      router.push({
        pathname: "/(tabs)/detailMhs/[id]",
        params: { id: item.id }
      } as any);
    }
  };

  // --- RENDER SCREEN LIST MATKUL ---
  const renderListMatkul = () => (
    <View style={styles.listWrapper}>
      {dataMatkul.length === 0 ? (
        <Text style={{ textAlign: 'center', color: theme.textSecondary, marginTop: 20 }}>Tidak ada data mata kuliah</Text>
      ) : (
        dataMatkul.map((item) => (
          <View key={item.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={[styles.idBadge, { backgroundColor: theme.primary + '20' }]}>
              <Text style={[styles.idText, { color: theme.primary }]}>ID: {item.id}</Text>
            </View>
            <View style={styles.cardContent}>
              <Text style={[styles.mainTitle, { color: theme.text }]} numberOfLines={1}>{item.nama_matkul}</Text>
              <Text style={[styles.subTitle, { color: theme.textSecondary }]}>{item.kode_matkul} • {item.sks} SKS</Text>
            </View>
            <TouchableOpacity style={[styles.detailBtn, { backgroundColor: theme.primary }]} onPress={() => handleBukaDetail(item, 'matkul')}>
              <Text style={styles.detailBtnText}>Detail</Text>
            </TouchableOpacity>
          </View>
        ))
      )}
    </View>
  );

  // --- RENDER SCREEN LIST DOSEN ---
  const renderListDosen = () => (
    <View style={styles.listWrapper}>
      {dataDosen.length === 0 ? (
        <Text style={{ textAlign: 'center', color: theme.textSecondary, marginTop: 20 }}>Tidak ada data dosen</Text>
      ) : (
        dataDosen.map((item) => (
          <View key={item.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={[styles.avatarBox, { backgroundColor: '#3498db20' }]}>
              <Ionicons name="school" size={22} color="#3498db" />
            </View>
            <View style={styles.cardContent}>
              <Text style={[styles.mainTitle, { color: theme.text }]} numberOfLines={1}>{item.name}</Text>
              <Text style={[styles.subTitle, { color: theme.textSecondary }]}>NIDN: {item.nomor_induk}</Text>
            </View>
            <TouchableOpacity style={[styles.detailBtn, { backgroundColor: theme.primary }]} onPress={() => handleBukaDetail(item, 'dosen')}>
              <Text style={styles.detailBtnText}>Detail</Text>
            </TouchableOpacity>
          </View>
        ))
      )}
    </View>
  );

  // --- RENDER SCREEN LIST MAHASISWA ---
  const renderListMahasiswa = () => (
    <View style={styles.listWrapper}>
      {dataMahasiswa.length === 0 ? (
        <Text style={{ textAlign: 'center', color: theme.textSecondary, marginTop: 20 }}>Tidak ada data mahasiswa</Text>
      ) : (
        dataMahasiswa.map((item) => (
          <View key={item.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={[styles.avatarBox, { backgroundColor: '#2ecc7120' }]}>
              <Ionicons name="person" size={22} color="#2ecc71" />
            </View>
            <View style={styles.cardContent}>
              <Text style={[styles.mainTitle, { color: theme.text }]} numberOfLines={1}>{item.name}</Text>
              <Text style={[styles.subTitle, { color: theme.textSecondary }]}>NIM: {item.nomor_induk}</Text>
            </View>
            <TouchableOpacity style={[styles.detailBtn, { backgroundColor: theme.primary }]} onPress={() => handleBukaDetail(item, 'mahasiswa')}>
              <Text style={styles.detailBtnText}>Detail</Text>
            </TouchableOpacity>
          </View>
        ))
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      
      {/* Header Tab Geser */}
      <View style={[styles.headerContainer, { backgroundColor: theme.primary }]}>
        <View style={[styles.tabContainer, { backgroundColor: theme.primaryDark || '#1a5276' }]}>
          <TouchableOpacity 
            style={[styles.tabButton, activeTab === 'dosen' && { backgroundColor: theme.surface }]}
            onPress={() => setActiveTab('dosen')}
          >
            <Text style={[styles.tabText, activeTab === 'dosen' ? { color: theme.primary } : { color: theme.onPrimary }]}>Dosen</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.tabButton, activeTab === 'mahasiswa' && { backgroundColor: theme.surface }]}
            onPress={() => setActiveTab('mahasiswa')}
          >
            <Text style={[styles.tabText, activeTab === 'mahasiswa' ? { color: theme.primary } : { color: theme.onPrimary }]}>Mahasiswa</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.tabButton, activeTab === 'matkul' && { backgroundColor: theme.surface }]}
            onPress={() => setActiveTab('matkul')}
          >
            <Text style={[styles.tabText, activeTab === 'matkul' ? { color: theme.primary } : { color: theme.onPrimary }]}>Matkul</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Area Tampilan List */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {isLoading ? (
          <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 50 }} />
        ) : (
          <>
            {activeTab === 'matkul' && renderListMatkul()}
            {activeTab === 'dosen' && renderListDosen()}
            {activeTab === 'mahasiswa' && renderListMahasiswa()}
          </>
        )}
      </ScrollView>

    </View>
  );
}

const styles = StyleSheet.create({
  headerContainer: { paddingTop: Platform.OS === 'ios' ? 60 : 40, paddingBottom: 20, paddingHorizontal: 20, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10 },
  tabContainer: { flexDirection: 'row', borderRadius: 15, padding: 4 },
  tabButton: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontWeight: 'bold', fontSize: 14 },
  listWrapper: { marginTop: 10 },
  card: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 16, borderWidth: 1, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 },
  idBadge: { width: 50, height: 50, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  idText: { fontWeight: 'bold', fontSize: 14 },
  avatarBox: { width: 50, height: 50, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  cardContent: { flex: 1, paddingHorizontal: 12 },
  mainTitle: { fontSize: 15, fontWeight: 'bold', marginBottom: 3 },
  subTitle: { fontSize: 12, fontWeight: '500' },
  detailBtn: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10 },
  detailBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: 'bold' }
});