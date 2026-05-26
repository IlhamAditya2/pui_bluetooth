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

export default function MahasiswaJadwalScreen() {
  const theme = useColorScheme() === 'dark' ? COLORS.dark : COLORS.light;
  const { token, user } = useAuth();
  
  const [listKrs, setListKrs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Paksa ambil data baru setiap kali tab Jadwal dibuka
  useFocusEffect(
    useCallback(() => {
      loadJadwalMahasiswa();
    }, [])
  );

  const loadJadwalMahasiswa = async () => {
    setIsLoading(true);
    try {
      // Menembak data profil detail berdasarkan ID user mahasiswa yang sedang login
      const res = await apiService.request(`/admin/users/detail/${user?.id}`, 'GET', null, token!);
      if (res.ok && res.data) {
        // Mengambil array krs dari response data user
        setListKrs(res.data.krs || []);
      } else {
        Alert.alert('Info', 'Gagal memuat jadwal KRS. Pastikan data akun Anda sinkron.');
      }
    } catch (error) {
      console.log("Error fetch jadwal mahasiswa:", error);
    }
    setIsLoading(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadJadwalMahasiswa();
    setRefreshing(false);
  };

  // Aksi ketika mahasiswa melihat detail status kehadiran atau rekap presensi mata kuliah tersebut
  const handleBukaDetailPresensiMatkul = (jadwalId: number, namaMatkul: string) => {
    router.push({
      pathname: "/(tabs)/riwayatSesi/[id]",
      params: { id: jadwalId, matkul: namaMatkul }
    } as any);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      {/* Header Utama */}
      <View style={[styles.topBar, { backgroundColor: theme.primary }]}>
        <Text style={styles.topBarTitle}>Jadwal Kuliah Saya</Text>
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
          <Text style={[styles.sectionTitle, { color: theme.text }]}>KRS Semester Ini</Text>
          <Text style={{ color: theme.textSecondary, fontSize: 13, marginTop: 4 }}>
            Daftar seluruh kelas yang Anda ambil. Pilih kelas untuk melihat rekapitulasi status kehadiran Anda.
          </Text>
        </View>

        {isLoading && !refreshing ? (
          <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 50 }} />
        ) : listKrs.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="calendar-clear-outline" size={80} color={theme.border} />
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              Anda belum memiliki kartu rencana studi (KRS) atau jadwal kuliah di semester ini.
            </Text>
          </View>
        ) : (
          listKrs.map((item, index) => {
            // Unpack object jadwal dari item KRS mahasiswa
            const j = item.jadwal;
            if (!j) return null;

            const namaMatkul = j.mata_kuliah?.nama_matkul || 'Mata Kuliah';
            const kodeMatkul = j.mata_kuliah?.kode_matkul || '-';
            const sksMatkul = j.mata_kuliah?.sks || '0';
            const namaDosen = j.dosen?.name || 'Dosen Pengampu';

            return (
              <View key={`krs-${j.id}-${index}`} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                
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

                {/* Bagian Tengah Card: Info Waktu, Ruangan & Dosen */}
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
                  <View style={styles.infoRow}>
                    <Ionicons name="person-outline" size={18} color={theme.textSecondary} />
                    <Text style={[styles.infoText, { color: theme.text }]} numberOfLines={1}>
                      Dosen: {namaDosen}
                    </Text>
                  </View>
                </View>

                {/* Bagian Bawah Card: Tombol Aksi */}
                <View style={styles.cardFooter}>
                  <TouchableOpacity 
                    style={[styles.actionBtn, { backgroundColor: theme.primary }]}
                    onPress={() => handleBukaDetailPresensiMatkul(j.id, namaMatkul)}
                  >
                    <Text style={styles.actionBtnText}>LIHAT REKAP KEHADIRAN</Text>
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