import React, { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, useColorScheme, TouchableOpacity, 
  ScrollView, ActivityIndicator, Platform, Alert
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../../constants/theme';
import { apiService } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';

export default function DetailAbsensiScreen() {
  const theme = useColorScheme() === 'dark' ? COLORS.dark : COLORS.light;
  const { token } = useAuth();
  
  // Tangkap ID Sesi dari URL parameter
  const { id } = useLocalSearchParams(); 

  const [listMahasiswa, setListMahasiswa] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadDetailSesi();
    }
  }, [id]);

  const loadDetailSesi = async () => {
    setIsLoading(true);
    try {
      // ⚠️ FIX: Disamakan dengan Route Laravel: Route::get('/sesi/{sesi_id}/detail', ...)
      const res = await apiService.request(`/dosen/sesi/${id}/detail`, 'GET', null, token!);
      
      if (res.ok) {
        // Asumsi data array mahasiswa ada di res.data.data atau res.data.hadir
        setListMahasiswa(res.data.data || res.data.hadir || res.data || []);
      } else {
        Alert.alert('Info', 'Gagal memuat detail data absensi mahasiswa.');
      }
    } catch (error) {
      console.log("Error fetch detail sesi:", error);
      Alert.alert('Error', 'Gangguan koneksi ke server.');
    }
    setIsLoading(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      {/* Header Utama */}
      <View style={[styles.topBar, { backgroundColor: theme.primary }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.topBarTitle}>Daftar Kehadiran</Text>
          <Text style={styles.topBarSubTitle}>Sesi ID: {id}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.headerSection}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Hasil Rekam Radar</Text>
          <Text style={{ color: theme.textSecondary, fontSize: 13, marginTop: 4 }}>
            Daftar mahasiswa yang terdeteksi dan divalidasi pada sesi ini.
          </Text>
        </View>

        {isLoading ? (
          <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 50 }} />
        ) : listMahasiswa.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="people-outline" size={80} color={theme.border} />
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              Tidak ada data mahasiswa pada sesi ini.
            </Text>
          </View>
        ) : (
          listMahasiswa.map((mhs, index) => {
            // Membaca status untuk warna UI (asumsi field bernama status_kehadiran atau status)
            const status = (mhs.status_kehadiran || mhs.status || 'hadir').toLowerCase();
            const isHadir = status === 'hadir';
            const statusColor = isHadir ? '#2ecc71' : '#e74c3c';
            const iconName = isHadir ? 'checkmark-circle' : 'close-circle';

            return (
              <View key={`mhs-${mhs.id || index}`} style={[styles.mhsCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <View style={[styles.avatarCircle, { backgroundColor: theme.primary + '15' }]}>
                  <Ionicons name="person" size={20} color={theme.primary} />
                </View>
                
                <View style={{ flex: 1, marginRight: 10 }}>
                  <Text style={[styles.mhsNameText, { color: theme.text }]} numberOfLines={1}>
                    {mhs.mahasiswa?.name || mhs.nama || mhs.name || 'Nama Mahasiswa'}
                  </Text>
                  <Text style={{ color: theme.textSecondary, fontSize: 12, marginTop: 2 }}>
                    NIM: {mhs.mahasiswa?.nomor_induk || mhs.nim || '-'}
                  </Text>
                </View>

                <View style={[styles.statusBadge, { backgroundColor: statusColor + '20' }]}>
                  <Ionicons name={iconName} size={14} color={statusColor} style={{ marginRight: 4 }} />
                  <Text style={[styles.statusText, { color: statusColor }]}>
                    {status.toUpperCase()}
                  </Text>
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
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 5,
  },
  backBtn: { padding: 4, marginRight: 12 },
  topBarTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFF' },
  topBarSubTitle: { fontSize: 13, color: '#FFF', opacity: 0.8, marginTop: 2 },
  scrollContent: { padding: 20, paddingBottom: 50 },
  headerSection: { marginBottom: 20 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold' },
  emptyState: { alignItems: 'center', justifyContent: 'center', marginTop: 60, paddingHorizontal: 30 },
  emptyText: { fontSize: 15, textAlign: 'center', marginTop: 15, lineHeight: 22 },
  mhsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  avatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  mhsNameText: { fontSize: 15, fontWeight: 'bold' },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  statusText: { fontSize: 11, fontWeight: 'bold' }
});