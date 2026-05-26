import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useColorScheme, Platform, View, ActivityIndicator } from 'react-native'; // <-- Impor View & ActivityIndicator
import { COLORS } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';

export default function TabLayout() {
  const theme = useColorScheme() === 'dark' ? COLORS.dark : COLORS.light;
  const { role } = useAuth(); // Mengambil role user yang sedang login

  // JURUS SAKTI 1: Tentukan halaman utama (pintu pulang) secara dinamis berdasarkan role
  const getInitialRouteName = () => {
    if (role === 'admin') return 'Adminindex';
    if (role === 'dosen') return 'Dosenindex';
    if (role === 'mahasiswa') return 'Mahasiswaindex';
    return undefined;
  };

  // JURUS SAKTI 2: Proteksi jika role belum selesai dimuat dari Context/AsyncStorage saat pertama kali app dibuka
  if (!role) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.background }}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <Tabs 
      initialRouteName={getInitialRouteName()} 
      backBehavior="initialRoute" // ✨ FIX: Taruh di sini bosku, jadi prop langsung dari tag <Tabs>
      screenOptions={{ 
        headerShown: false, 
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: '#94A3B8',
        
        // HAPUS baris backBehavior yang ada di sini sebelumnya! ❌

        tabBarStyle: { 
          backgroundColor: theme.surface, 
          borderTopColor: theme.border, 
          height: Platform.OS === 'android' ? 70 : 85, 
          minHeight: Platform.OS === 'android' ? 70 : 85, 
          paddingBottom: Platform.OS === 'android' ? 10 : 30,
          paddingTop: 5,
          marginBottom: Platform.OS === 'android' ? 35 : 0,
        }
      }}
    >
      
      {/* =========================================================================
          TAB MENU SISI ADMIN 
          ========================================================================= */}
      <Tabs.Screen 
        name="Adminindex" 
        options={{ 
          title: 'Home', 
          tabBarIcon: ({color}) => <Ionicons name="grid" size={24} color={color}/>,
          href: role === 'admin' ? undefined : null, 
        }} 
      />
      <Tabs.Screen 
        name="Adminkelola" 
        options={{ 
          title: 'Kelola', 
          tabBarIcon: ({color}) => <Ionicons name="hammer" size={24} color={color}/>,
          href: role === 'admin' ? undefined : null,
        }} 
      />
      <Tabs.Screen 
        name="Admindaftar" 
        options={{ 
          title: 'Daftar', 
          tabBarIcon: ({color}) => <Ionicons name="list" size={24} color={color}/>,
          href: role === 'admin' ? undefined : null,
        }} 
      />
      <Tabs.Screen 
        name="Adminpengaturan" 
        options={{ 
          title: 'Setup Admin', 
          tabBarIcon: ({color}) => <Ionicons name="settings" size={24} color={color}/>,
          href: role === 'admin' ? undefined : null,
        }} 
      />

      {/* =========================================================================
          TAB MENU SISI DOSEN 
          ========================================================================= */}
      <Tabs.Screen 
        name="Dosenindex" 
        options={{ 
          title: 'Home', 
          tabBarIcon: ({color}) => <Ionicons name="home" size={24} color={color}/>,
          href: role === 'dosen' ? undefined : null,
        }} 
      />
      <Tabs.Screen 
        name="Dosenjadwal" 
        options={{ 
          title: 'Jadwal', 
          tabBarIcon: ({color}) => <Ionicons name="calendar" size={24} color={color}/>,
          href: role === 'dosen' ? undefined : null,
        }} 
      />
      <Tabs.Screen 
        name="Dosenpresensi" 
        options={{ 
          title: 'Presensi', 
          tabBarIcon: ({color}) => <Ionicons name="bluetooth" size={24} color={color}/>, 
          href: role === 'dosen' ? undefined : null,
        }} 
      />
      <Tabs.Screen 
        name="Dosenpengaturan" 
        options={{ 
          title: 'Pengaturan', 
          tabBarIcon: ({color}) => <Ionicons name="person" size={24} color={color}/>,
          href: role === 'dosen' ? undefined : null,
        }} 
      />

      {/* =========================================================================
          TAB MENU SISI MAHASISWA 
          ========================================================================= */}
      <Tabs.Screen 
        name="Mahasiswaindex" 
        options={{ 
          title: 'Dashboard', 
          tabBarIcon: ({color}) => <Ionicons name="apps" size={24} color={color}/>,
          href: role === 'mahasiswa' ? undefined : null,
        }} 
      />
      <Tabs.Screen 
        name="Mahasiswajadwal" 
        options={{ 
          title: 'Jadwal KRS', 
          tabBarIcon: ({color}) => <Ionicons name="calendar-clear" size={24} color={color}/>,
          href: role === 'mahasiswa' ? undefined : null,
        }} 
      />
      <Tabs.Screen 
        name="Mahasiswapresensi" 
        options={{ 
          title: 'Presensi', 
          tabBarIcon: ({color}) => <Ionicons name="radio-button-on" size={24} color={color}/>, 
          href: role === 'mahasiswa' ? undefined : null,
        }} 
      />
      <Tabs.Screen 
        name="Mahasiswapengaturan" 
        options={{ 
          title: 'Pengaturan', 
          tabBarIcon: ({color}) => <Ionicons name="options" size={24} color={color}/>,
          href: role === 'mahasiswa' ? undefined : null,
        }} 
      />

      {/* =========================================================================
          JALUR SEMBUNYI (HIDDEN SUB-ROUTES)
          ========================================================================= */}
      <Tabs.Screen name="detailDosen/[id]" options={{ href: null }} />
      <Tabs.Screen name="detailMhs/[id]" options={{ href: null }} />
      <Tabs.Screen name="detailMatkul/[id]" options={{ href: null }} />
      <Tabs.Screen name="riwayatSesi/[id]" options={{ href: null }} />
      <Tabs.Screen name="detailAbsensi/[id]" options={{ href: null }} />

    </Tabs>
  );
}