import React, { useState, useEffect, useCallback } from 'react';
import { 
  StyleSheet, View, Text, ScrollView, TouchableOpacity, 
  useColorScheme, Platform, ActivityIndicator, RefreshControl 
} from 'react-native';
import { COLORS, FONTS } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router'; // FIX: Tambahkan useFocusEffect di sini
import { useAuth } from '../../context/AuthContext';
import { apiService } from '../../services/api';

export default function DosenIndexScreen() {
  const theme = useColorScheme() === 'dark' ? COLORS.dark : COLORS.light;
  const styles = getStyles(theme);

  // 1. Tarik data profil Dosen
  const { user, token } = useAuth(); 

  // 2. Siapkan wadah (state) untuk nangkep angka statistik dosen dari database
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({ 
    total_kelas: 0, 
    total_mahasiswa: 0, 
    sesi_hari_ini: 0,
    total_sesi: 0
  });

  // === FIX UTAMA: Paksa dashboard manggil API ulang SETIAP KALI dosen balik ke layar ini ===
  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
    }, []) // Kosong karena kita murni ingin mendeteksi fokus layar
  );

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const result = await apiService.request('/dosen/dashboard', 'GET', null, token!);
      if (result.ok && result.data) {
        setStats(result.data.data || stats);
      }
    } catch (error) {
      console.log("Endpoint dashboard dosen belum siap, pakai data 0 dulu");
    }
    setLoading(false);
  };

  // Handle pull-to-refresh
  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
  };

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.contentContainer}
      refreshControl={
        <RefreshControl 
          refreshing={refreshing} 
          onRefresh={onRefresh} 
          colors={[theme.primary]} 
          tintColor={theme.primary} 
        />
      }
    >
      {/* Header melengkung */}
      <View style={styles.curveHeader}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.greeting}>Selamat Mengajar,</Text>
            <Text style={styles.name}>
              {user?.role ? user.role.toUpperCase() : 'DOSEN'}
            </Text> 
          </View>
          <TouchableOpacity style={styles.bellIcon}>
            <Ionicons name="notifications-outline" size={26} color={theme.onPrimary} />
            <View style={styles.notifDot} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Kartu putih utama */}
      <View style={styles.mainCard}>
        {/* Profile Info */}
        <View style={styles.profileInfo}>
          <View style={styles.profileIcon}>
            <Ionicons name="person-circle" size={60} color={theme.primary} />
          </View>
          <View style={styles.profileText}>
            <Text style={[styles.profileName, { color: theme.text }]} numberOfLines={1}>{user?.name}</Text>
            <Text style={[styles.profileEmail, { color: theme.textSecondary }]}>{user?.email}</Text>
            <Text style={[styles.profileNip, { color: theme.textSecondary }]}>
              NIDN: {user?.nomor_induk ? user.nomor_induk : '-'}
            </Text>
          </View>
        </View>

        <Text style={styles.cardTitle}>Menu Utama</Text>

        <View style={styles.menuGrid}>
          {/* SINKRONISASI SHORTCUT DASHBOARD MENGGUNAKAN JALUR DOSEN */}
          <Shortcut 
            icon="calendar" 
            label="Jadwal Kelas" 
            color="#be4bdb" 
            path="/(tabs)/Dosenjadwal" 
            styles={styles} 
            theme={theme} 
          />
          <Shortcut 
            icon="bluetooth" 
            label="Presensi" 
            color="#208AEF" 
            path="/(tabs)/Dosenpresensi" 
            styles={styles} 
            theme={theme} 
          />
          <Shortcut 
            icon="settings" 
            label="Pengaturan" 
            color="#94A3B8" 
            path="/(tabs)/Dosenpengaturan" 
            styles={styles} 
            theme={theme} 
          />
        </View>
      </View>

      {/* Ringkasan Sistem Dinamis */}
      <View style={styles.highlightCard}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
          <Text style={styles.highlightTitle}>Ringkasan Mengajar</Text>
          {loading && !refreshing && <ActivityIndicator size="small" color={theme.primary} />}
        </View>
        
        <View style={styles.row}>
          <StatBox label="Total Kelas" value={stats.total_kelas} theme={theme} styles={styles} />
          <StatBox label="Mahasiswa" value={stats.total_mahasiswa} theme={theme} styles={styles} />
        </View>
        
        <View style={[styles.row, { marginTop: 15 }]}>
          <StatBox label="Total Sesi" value={stats.total_sesi} theme={theme} styles={styles} />
          <StatBox label="Sesi Hari Ini" value={stats.sesi_hari_ini} theme={theme} styles={styles} highlight={true} />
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
    paddingBottom: 100, 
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
    justifyContent: 'flex-start',
    gap: '5%',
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