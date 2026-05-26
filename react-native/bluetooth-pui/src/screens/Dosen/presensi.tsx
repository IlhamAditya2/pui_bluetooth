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

export default function DosenPresensiScreen() {
  const theme = useColorScheme() === 'dark' ? COLORS.dark : COLORS.light;
  const { token } = useAuth();
  
  const [jadwals, setJadwals] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchJadwalHariIni();
    }, [])
  );

  const fetchJadwalHariIni = async () => {
    setLoading(true);
    const result = await apiService.request('/dosen/jadwal', 'GET', null, token!);
    if (result.ok) {
      setJadwals(result.data.data || result.data || []);
    } else {
      Alert.alert('Error', 'Gagal memuat jadwal kuliah.');
    }
    setLoading(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchJadwalHariIni();
    setRefreshing(false);
  };

  // FIX UTAMA: Langsung pindah ke halaman Scanner membawa ID Jadwal. 
  // BUKAN memanggil API Buka Sesi di sini.
  const handleBukaPresensi = (jadwalId: number, namaMatkul: string) => {
    router.push({
      pathname: "/(scanner)/aktif/[id]",
      params: { id: jadwalId, matkul: namaMatkul }
    } as any);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={[styles.topBar, { backgroundColor: theme.primary }]}>
        <Text style={styles.topBarTitle}>Menu Presensi</Text>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.primary]} tintColor={theme.primary} />}
      >
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Jadwal Perkuliahan</Text>
        <Text style={{ color: theme.textSecondary, fontSize: 13, marginTop: 4, marginBottom: 20 }}>
          Silakan pilih jadwal untuk masuk ke ruangan presensi dan mengaktifkan scanner.
        </Text>

        {loading && !refreshing ? (
          <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 50 }} />
        ) : jadwals.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="calendar-outline" size={80} color={theme.border} />
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>Tidak ada jadwal kelas tersedia.</Text>
          </View>
        ) : (
          jadwals.map((j) => (
            <View key={j.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.matkulText, { color: theme.text }]} numberOfLines={2}>
                    {j.mata_kuliah?.nama_matkul}
                  </Text>
                  <Text style={[styles.kodeText, { color: theme.textSecondary }]}>
                    {j.mata_kuliah?.kode_matkul}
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
                style={[styles.btnMulai, { backgroundColor: '#2ecc71' }]} 
                onPress={() => handleBukaPresensi(j.id, j.mata_kuliah?.nama_matkul)}
              >
                <Text style={styles.btnMulaiText}>BUKA PRESENSI</Text>
                <Ionicons name="chevron-forward" size={18} color="#FFF" style={{ marginLeft: 8 }} />
              </TouchableOpacity>
            </View>
          ))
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
  matkulText: { fontSize: 18, fontWeight: 'bold', marginBottom: 4 },
  kodeText: { fontSize: 13, fontWeight: '600' },
  cardBody: { marginBottom: 16, gap: 4 },
  infoText: { fontSize: 13, fontWeight: '500' },
  btnMulai: { flexDirection: 'row', padding: 14, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  btnMulaiText: { color: '#FFF', fontWeight: 'bold', fontSize: 14 },
});