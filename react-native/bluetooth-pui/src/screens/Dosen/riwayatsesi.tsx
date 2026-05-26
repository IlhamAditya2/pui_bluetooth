import React, { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, useColorScheme, TouchableOpacity, 
  ScrollView, ActivityIndicator, Platform 
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/theme';
import { apiService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';

export default function RiwayatSesiScreen() {
  const theme = useColorScheme() === 'dark' ? COLORS.dark : COLORS.light;
  const { token } = useAuth();
  
  // Tangkap ID jadwal dan nama matkul yang dilempar dari layar sebelumnya
  const { id, matkul } = useLocalSearchParams(); 

  const [listSesi, setListSesi] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadRiwayatSesi();
  }, [id]);

  const loadRiwayatSesi = async () => {
    setIsLoading(true);
    // Tembak endpoint riwayat sesi di Laravel lu (sudah lu buat di DosenApiController)
    const res = await apiService.request(`/dosen/jadwal/${id}/sesi`, 'GET', null, token!);
    if (res.ok) {
      setListSesi(res.data.data || []);
    }
    setIsLoading(false);
  };

  const formatTanggal = (tanggal: string) => {
    try {
      return format(new Date(tanggal), 'EEEE, dd MMMM yyyy - HH:mm', { locale: idLocale });
    } catch {
      return tanggal;
    }
  };

  // FIX: Gunakan template literal (backtick) agar ID masuk ke URL dengan benar
  const handleBukaDetailAbsen = (sesiId: number) => {
    router.push(`/(tabs)/detailAbsensi/${sesiId}` as any);
  };

  // FIX UTAMA: Fungsi khusus untuk tombol back agar kembali ke tab Jadwal Dosen
  const handleKembaliKeJadwal = () => {
    router.push('/(tabs)/Dosenjadwal');
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={[styles.topBar, { backgroundColor: theme.primary }]}>
        {/* Tombol Back diubah menggunakan handleKembaliKeJadwal */}
        <TouchableOpacity onPress={handleKembaliKeJadwal} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.topBarTitle}>Riwayat Pertemuan</Text>
          <Text style={styles.topBarSubTitle} numberOfLines={1}>{matkul}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {isLoading ? (
          <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 50 }} />
        ) : listSesi.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="document-text-outline" size={80} color={theme.border} />
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              Belum ada riwayat pertemuan/sesi presensi untuk kelas ini.
            </Text>
          </View>
        ) : (
          listSesi.map((sesi, index) => (
            <TouchableOpacity 
              key={sesi.id} 
              style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
              onPress={() => handleBukaDetailAbsen(sesi.id)}
              activeOpacity={0.7}
            >
              <View style={[styles.iconWrapper, { backgroundColor: theme.primary + '15' }]}>
                <Text style={[styles.sesiNumber, { color: theme.primary }]}>{listSesi.length - index}</Text>
                <Text style={[styles.sesiLabelText, { color: theme.primary }]}>Sesi</Text>
              </View>
              
              <View style={styles.sesiInfo}>
                <Text style={[styles.tanggalText, { color: theme.text }]}>
                  {formatTanggal(sesi.tanggal || sesi.created_at)}
                </Text>
                <Text style={[styles.statusText, { color: sesi.status === 'selesai' ? COLORS.light.success : theme.primary }]}>
                  Status: {sesi.status?.toUpperCase() || 'SELESAI'}
                </Text>
              </View>

              <Ionicons name="chevron-forward" size={20} color={theme.textSecondary} />
            </TouchableOpacity>
          ))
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
  emptyState: { alignItems: 'center', justifyContent: 'center', marginTop: 60, paddingHorizontal: 30 },
  emptyText: { fontSize: 15, textAlign: 'center', marginTop: 15, lineHeight: 22 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  iconWrapper: {
    width: 55,
    height: 55,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  sesiNumber: { fontSize: 20, fontWeight: 'bold', marginBottom: -2 },
  sesiLabelText: { fontSize: 10, fontWeight: 'bold' },
  sesiInfo: { flex: 1 },
  tanggalText: { fontSize: 14, fontWeight: 'bold', marginBottom: 6 },
  statusText: { fontSize: 12, fontWeight: '600' }
});