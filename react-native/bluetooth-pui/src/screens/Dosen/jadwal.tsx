import React, { useState, useCallback } from 'react';
import { 
  View, Text, StyleSheet, useColorScheme, TouchableOpacity, 
  ScrollView, ActivityIndicator, Platform, RefreshControl, Alert 
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/theme';
import { apiService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function DosenJadwalScreen() {
  const theme = useColorScheme() === 'dark' ? COLORS.dark : COLORS.light;
  const { token } = useAuth();
  
  const [listJadwal, setListJadwal] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Paksa ambil data baru setiap kali tab Jadwal dibuka
  useFocusEffect(
    useCallback(() => {
      loadJadwalDosen();
    }, [])
  );

  const loadJadwalDosen = async () => {
    setIsLoading(true);
    try {
      // Endpoint ini nyambung ke rute /dosen/jadwal di Laravel lu
      const res = await apiService.request('/dosen/jadwal', 'GET', null, token!);
      if (res.ok) {
        // Asumsi data array dikirim di dalam properti data (res.data.data) atau langsung (res.data)
        setListJadwal(res.data.data || res.data || []);
      } else {
        Alert.alert('Info', 'Gagal memuat jadwal mengajar. Pastikan endpoint sudah siap.');
      }
    } catch (error) {
      console.log("Error fetch jadwal:", error);
    }
    setIsLoading(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadJadwalDosen();
    setRefreshing(false);
  };

  // Aksi ketika dosen mengklik tombol "Lihat Sesi Pertemuan"
  const handleBukaRiwayatSesi = (jadwalId: number, namaMatkul: string) => {
    // Arahkan ke halaman riwayat sesi dengan membawa ID jadwal
    router.push({
      pathname: "/(tabs)/riwayatSesi/[id]",
      params: { id: jadwalId, matkul: namaMatkul }
    } as any);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      {/* Header Utama */}
      <View style={[styles.topBar, { backgroundColor: theme.primary }]}>
        <Text style={styles.topBarTitle}>Jadwal Mengajar Saya</Text>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh} 
            colors={[theme.primary]} 
            tintColor={theme.primary} 
          />
        }
      >
        <View style={styles.headerSection}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Semester Aktif</Text>
          <Text style={{ color: theme.textSecondary, fontSize: 13, marginTop: 4 }}>
            Pilih kelas untuk melihat atau mengelola riwayat sesi presensi mahasiswa.
          </Text>
        </View>

        {isLoading && !refreshing ? (
          <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 50 }} />
        ) : listJadwal.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="calendar-clear-outline" size={80} color={theme.border} />
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              Anda belum memiliki jadwal mengajar di semester ini.
            </Text>
          </View>
        ) : (
          listJadwal.map((j, index) => {
            // Amankan pembacaan properti relasi sesuai mapping Laravel
            const namaMatkul = j.mata_kuliah?.nama_matkul || j.mata_kuliah?.nama_matkul || 'Mata Kuliah';
            const kodeMatkul = j.mata_kuliah?.kode_matkul || j.mata_kuliah?.kode_matkul || '-';
            const sksMatkul = j.mata_kuliah?.sks || j.mata_kuliah?.sks || '0';

            return (
              <View key={`jadwal-${j.id}-${index}`} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                
                {/* Bagian Atas Card: Info Matkul */}
                <View style={[styles.cardHeader, { borderBottomColor: theme.border }]}>
                  <View style={[styles.iconWrapper, { backgroundColor: theme.primary + '20' }]}>
                    <Ionicons name="book" size={24} color={theme.primary} />
                  </View>
                  <View style={styles.matkulInfo}>
                    <Text style={[styles.matkulName, { color: theme.text }]} numberOfLines={2}>
                      {namaMatkul}
                    </Text>
                    <Text style={[styles.matkulCode, { color: theme.textSecondary }]}>
                      {kodeMatkul} • {sksMatkul} SKS
                    </Text>
                  </View>
                </View>

                {/* Bagian Tengah Card: Info Waktu & Ruangan */}
                <View style={styles.cardBody}>
                  <View style={styles.infoRow}>
                    <Ionicons name="time-outline" size={18} color={theme.textSecondary} />
                    <Text style={[styles.infoText, { color: theme.text }]}>
                      {j.hari}, {j.jam_mulai} - {j.jam_selesai}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="location-outline" size={18} color={theme.textSecondary} />
                    <Text style={[styles.infoText, { color: theme.text }]}>
                      Ruangan: {j.ruangan || 'Belum Ditentukan'}
                    </Text>
                  </View>
                </View>

                {/* Bagian Bawah Card: Tombol Aksi */}
                <View style={styles.cardFooter}>
                  <TouchableOpacity 
                    style={[styles.actionBtn, { backgroundColor: theme.primary }]}
                    onPress={() => handleBukaRiwayatSesi(j.id, namaMatkul)}
                  >
                    <Text style={styles.actionBtnText}>LIHAT RIWAYAT SESI</Text>
                    <Ionicons name="chevron-forward" size={18} color="#FFF" />
                  </TouchableOpacity>
                </View>

              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { 
    paddingTop: Platform.OS === 'ios' ? 50 : 35, 
    paddingBottom: 20, 
    paddingHorizontal: 20,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  topBarTitle: { 
    fontSize: 22, 
    fontWeight: 'bold', 
    color: '#FFF' 
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  headerSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 60,
    paddingHorizontal: 30,
  },
  emptyText: {
    fontSize: 15,
    textAlign: 'center',
    marginTop: 15,
    lineHeight: 22,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  iconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  matkulInfo: {
    flex: 1,
  },
  matkulName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  matkulCode: {
    fontSize: 13,
    fontWeight: '600',
  },
  cardBody: {
    padding: 16,
    gap: 10,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoText: {
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 8,
  },
  cardFooter: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  actionBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
  },
  actionBtnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
});