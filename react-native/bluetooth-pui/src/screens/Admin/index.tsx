// src/screens/Admin/index.tsx
import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, View, Text, ScrollView, TouchableOpacity, 
  useColorScheme, Platform, ActivityIndicator, RefreshControl 
} from 'react-native';
import { COLORS, FONTS } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../../context/AuthContext'; // Panggil brankas data
import { apiService } from '../../services/api'; // Panggil fungsi API

export default function AdminIndexScreen() {
  const theme = useColorScheme() === 'dark' ? COLORS.dark : COLORS.light;
  const styles = getStyles(theme);

  // 1. Tarik data profil Admin yang lagi login dan tokennya
  const { user, token } = useAuth(); 

  // BUAT NGECEK DATA BANG: Liat di terminal expo lu, ada gak field nomor_induk nya?
  useEffect(() => {
    console.log("Cek isi data user cok:", user);
  }, [user]);

  // 2. Siapkan wadah (state) untuk nangkep angka dari database
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false); // State baru buat buletan refresh
  const [stats, setStats] = useState({ 
    total_dosen: 0, 
    total_mahasiswa: 0, 
    total_matkul: 0,
    sesi_aktif: 0 // Tambahan fitur pro
  });

  // 3. Tembak API saat layar pertama kali dibuka
  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    // Asumsi lu punya endpoint /admin/dashboard di Laravel lu
    const result = await apiService.request('/admin/dashboard', 'GET', null, token!);
    if (result.ok) {
      setStats(result.data.data);
    }
    setLoading(false);
  };

  // Fungsi baru buat handle pas ditarik ke bawah
  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData(); // Panggil ulang API-nya
    setRefreshing(false);
  };

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.contentContainer}
      // Nambahin RefreshControl di sini bang
      refreshControl={
        <RefreshControl 
          refreshing={refreshing} 
          onRefresh={onRefresh} 
          colors={[theme.primary]} // Warna buletan di Android
          tintColor={theme.primary} // Warna buletan di iOS
        />
      }
    >
      {/* Header melengkung kuning/biru */}
      <View style={styles.curveHeader}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.greeting}>Selamat Datang,</Text>
            {/* Dinamis: Tampilkan ROLE Admin (huruf kapital) */}
            <Text style={styles.name}>
              {user?.role ? user.role.toUpperCase() : 'ADMIN'}
            </Text> 
          </View>
          <TouchableOpacity style={styles.bellIcon}>
            <Ionicons name="notifications-outline" size={26} color={theme.onPrimary} />
            {/* Indikator Titik Merah Notif (Opsional Pemanis) */}
            <View style={styles.notifDot} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Kartu putih utama */}
      <View style={styles.mainCard}>
        {/* Profile Info Dinamis */}
        <View style={styles.profileInfo}>
          <View style={styles.profileIcon}>
            <Ionicons name="person-circle" size={60} color={theme.primary} />
          </View>
          <View style={styles.profileText}>
            <Text style={[styles.profileName, { color: theme.text }]} numberOfLines={1}>{user?.name}</Text>
            <Text style={[styles.profileEmail, { color: theme.textSecondary }]}>{user?.email}</Text>
            {/* GUA PAKE nomor_induk DISINI BANG. Kalau tulisan 'Kosong' yang muncul, berarti API lu belom ngirim datanya */}
            <Text style={[styles.profileNip, { color: theme.textSecondary }]}>
              NIP: {user?.nomor_induk ? user.nomor_induk : 'Kosong (Cek API/AuthContext lu)'}
            </Text>
          </View>
        </View>

        <Text style={styles.cardTitle}>Akses Cepat</Text>

        <View style={styles.menuGrid}>
          {/* SINKRONISASI SHORTCUT DASHBOARD MENGGUNAKAN STRING STRIP PARAMS */}
          <Shortcut 
            icon="people" 
            label="Dosen" 
            color="#4dabf7" 
            path="/(tabs)/Admindaftar?tab=dosen" // FIX: Gunakan string biasa agar tidak "Page not found"
            styles={styles} 
            theme={theme} 
          />
          
          <Shortcut 
            icon="school" 
            label="Mahasiswa" 
            color="#63e6be" 
            path="/(tabs)/Admindaftar?tab=mahasiswa" // FIX: Gunakan string biasa agar tidak "Page not found"
            styles={styles} 
            theme={theme} 
          />
          
          <Shortcut 
            icon="book" 
            label="Matkul" 
            color="#ff922b" 
            path="/(tabs)/Admindaftar?tab=matkul" // FIX: Gunakan string biasa agar tidak "Page not found"
            styles={styles} 
            theme={theme} 
          />
          <Shortcut icon="calendar" label="Jadwal" color="#be4bdb" path="/(tabs)/Adminkelola" styles={styles} theme={theme} />
          <Shortcut icon="stats-chart" label="Laporan" color="#ff6b6b" path="/(tabs)/Admindaftar" styles={styles} theme={theme} />
          <Shortcut icon="bluetooth" label="Sesi Radar" color="#208AEF" path="/(tabs)/Adminindex" styles={styles} theme={theme} />
        </View>
      </View>

      {/* Ringkasan Sistem Dinamis */}
      <View style={styles.highlightCard}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
          <Text style={styles.highlightTitle}>Ringkasan Sistem</Text>
          {loading && !refreshing && <ActivityIndicator size="small" color={theme.primary} />}
        </View>
        
        <View style={styles.row}>
          <StatBox label="Dosen" value={stats.total_dosen} theme={theme} styles={styles} />
          <StatBox label="Mahasiswa" value={stats.total_mahasiswa} theme={theme} styles={styles} />
        </View>
        
        {/* Baris Kedua Statistik (Ide Tambahan) */}
        <View style={[styles.row, { marginTop: 15 }]}>
          <StatBox label="Mata Kuliah" value={stats.total_matkul} theme={theme} styles={styles} />
          <StatBox label="Sesi Aktif" value={stats.sesi_aktif} theme={theme} styles={styles} highlight={true} />
        </View>
      </View>
    </ScrollView>
  );
}

// Komponen Shortcut (kotak kecil)
const Shortcut = ({ icon, label, color, path, styles, theme }: any) => {
  return (
    <TouchableOpacity style={styles.shortcutItem} onPress={() => router.push(path)} activeOpacity={0.7}>
      <View style={[styles.iconCircle, { backgroundColor: color + '20' }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>
      <Text style={[styles.shortcutLabel, { color: theme.text }]}>{label}</Text>
    </TouchableOpacity>
  );
};

// Komponen StatBox (dinamis)
const StatBox = ({ label, value, theme, styles, highlight = false }: any) => (
  <View style={[styles.statBox, { backgroundColor: theme.background, borderColor: highlight ? theme.primary : theme.border }]}>
    <Text style={[styles.statValue, { color: highlight ? theme.primary : theme.primaryDark }]}>{value}</Text>
    <Text style={[styles.statLabel, { color: theme.textSecondary }]}>{label}</Text>
  </View>
);

const getStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  contentContainer: {
    paddingBottom: 100, // Kasih jarak lebih bawah biar gak ketutup bottom navigation
  },
  curveHeader: {
    backgroundColor: theme.primary,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 175, 
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  greeting: {
    color: theme.onPrimary,
    fontSize: 14,
    opacity: 0.8,
  },
  name: {
    color: theme.onPrimary,
    fontSize: 22,
    fontWeight: 'bold',
  },
  bellIcon: {
    padding: 8,
    position: 'relative'
  },
  notifDot: {
    position: 'absolute',
    top: 8,
    right: 10,
    width: 10,
    height: 10,
    backgroundColor: COLORS.light.danger,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: theme.primary,
  },
  mainCard: {
    backgroundColor: theme.surface,
    marginHorizontal: 16,
    marginTop: -160, 
    borderRadius: 24,
    paddingVertical: 20,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 5,
    borderWidth: 1,
    borderColor: theme.border,
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  profileIcon: {
    marginRight: 16,
  },
  profileText: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  profileEmail: {
    fontSize: 13,
    marginBottom: 2,
  },
  profileNip: {
    fontSize: 12,
    fontWeight: '600'
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.text,
    marginBottom: 16,
    marginLeft: 4,
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  shortcutItem: {
    width: '30%',
    alignItems: 'center',
    marginBottom: 20,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  shortcutLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  highlightCard: {
    backgroundColor: theme.surface,
    marginHorizontal: 16,
    marginTop: 20,
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  highlightTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.text,
  },
  row: {
    flexDirection: 'row',
    gap: 15,
  },
  statBox: {
    flex: 1,
    padding: 15,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500'
  },
});