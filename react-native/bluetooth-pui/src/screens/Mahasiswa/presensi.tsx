import React, { useState, useCallback } from 'react';
import { 
  StyleSheet, Text, View, TouchableOpacity, ScrollView, 
  Alert, Platform, useColorScheme, ActivityIndicator, RefreshControl 
} from 'react-native';
import { COLORS } from '../../constants/theme';
import { apiService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function MahasiswaPresensiScreen() {
  const theme = useColorScheme() === 'dark' ? COLORS.dark : COLORS.light;
  const { token, user } = useAuth();
  
  const [jadwalKrs, setJadwalKrs] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState(false);

  // Ambil data KRS mahasiswa setiap kali halaman dibuka
  useFocusEffect(
    useCallback(() => {
      fetchKrsMahasiswa();
    }, [])
  );

  const fetchKrsMahasiswa = async () => {
    setLoading(true);
    try {
      // Mengambil data detail dosen/mahasiswa berdasarkan ID yang sudah lu buat di AdminApiController kemarin
      const result = await apiService.request(`/admin/users/detail/${user?.id}`, 'GET', null, token!);
      if (result.ok && result.data) {
        // Ambil array krs mahasiswa
        setJadwalKrs(result.data.krs || []);
      }
    } catch (error) {
      Alert.alert('Error', 'Gagal memuat jadwal KRS Anda.');
    }
    setLoading(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchKrsMahasiswa();
    setRefreshing(false);
  };

  // Aksi ketika mahasiswa klik mau absen di matkul tersebut
  const handleMasukRuangAbsen = (jadwalId: number, namaMatkul: string) => {
    // Navigasi masuk ke layar khusus pemancar (broadcaster) terisolasi
    router.push({
      pathname: "/(scanner)/pemancar/[id]",
      params: { id: jadwalId, matkul: namaMatkul }
    } as any);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      {/* Header */}
      <View style={[styles.topBar, { backgroundColor: theme.primary }]}>
        <Text style={styles.topBarTitle}>Presensi Kelas</Text>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.primary]} tintColor={theme.primary} />}
      >
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Mata Kuliah Hari Ini</Text>
        <Text style={{ color: theme.textSecondary, fontSize: 13, marginTop: 4, marginBottom: 20 }}>
          Silakan pilih mata kuliah yang sedang berlangsung saat ini untuk mengaktifkan pemancar kehadiran Bluetooth.
        </Text>

        {loading && !refreshing ? (
          <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 50 }} />
        ) : jadwalKrs.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="school-outline" size={80} color={theme.border} />
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              Anda belum mengambil kelas atau data KRS masih kosong.
            </Text>
          </View>
        ) : (
          jadwalKrs.map((item: any, idx: number) => {
            const j = item.jadwal;
            if (!j) return null;
            const namaMatkul = j.mata_kuliah?.nama_matkul || 'Mata Kuliah';
            const kodeMatkul = j.mata_kuliah?.kode_matkul || '-';

            return (
              <View key={`${j.id}-${idx}`} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.matkulText, { color: theme.text }]} numberOfLines={2}>
                      {namaMatkul}
                    </Text>
                    <Text style={[styles.kodeText, { color: theme.textSecondary }]}>
                      {kodeMatkul}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.cardBody}>
                  <Text style={[styles.infoText, { color: theme.textSecondary }]}>
                    <Ionicons name="time-outline" size={14} /> {j.hari}, {j.jam_mulai} - {j.jam_selesai}
                  </Text>
                  <Text style={[styles.infoText, { color: theme.textSecondary }]}>
                    <Ionicons name="location-outline" size={14} /> Ruang {j.ruangan}
                  </Text>
                </View>

                <TouchableOpacity 
                  style={[styles.btnMulai, { backgroundColor: theme.primary }]} 
                  onPress={() => handleMasukRuangAbsen(j.id, namaMatkul)}
                >
                  <Ionicons name="bluetooth" size={18} color="#FFF" style={{ marginRight: 6 }} />
                  <Text style={styles.btnMulaiText}>MASUK RUANG PRESENSI</Text>
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { paddingTop: Platform.OS === 'ios' ? 50 : 35, paddingBottom: 20, paddingHorizontal: 20, borderBottomLeftRadius: 25, borderBottomRightRadius: 25, elevation: 5 },
  topBarTitle: { fontSize: 22, fontWeight: 'bold', color: '#FFF' },
  scrollContent: { padding: 20, paddingBottom: 100 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold' },
  emptyState: { alignItems: 'center', justifyContent: 'center', marginTop: 60, paddingHorizontal: 30 },
  emptyText: { fontSize: 15, textAlign: 'center', marginTop: 15, lineHeight: 22 },
  card: { borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  matkulText: { fontSize: 17, fontWeight: 'bold', marginBottom: 4 },
  kodeText: { fontSize: 12, fontWeight: '600' },
  cardBody: { marginBottom: 16, gap: 4 },
  infoText: { fontSize: 13, fontWeight: '500' },
  btnMulai: { flexDirection: 'row', padding: 14, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  btnMulaiText: { color: '#FFF', fontWeight: 'bold', fontSize: 14 },
});