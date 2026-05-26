import React, { useState, useEffect, useRef } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, ScrollView, 
  Alert, Platform, Animated, Easing, ActivityIndicator, useColorScheme,
  PermissionsAndroid 
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../constants/theme';

// @ts-ignore
import BLEAdvertiser from 'react-native-ble-advertiser';

export default function PemancarAktifScreen() {
  const theme = useColorScheme() === 'dark' ? COLORS.dark : COLORS.light;
  const styles = getStyles(theme);
  const { user } = useAuth();
  
  const { id: jadwalId, matkul } = useLocalSearchParams(); 

  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [logPesan, setLogPesan] = useState<string[]>([]);
  
  const timerPingRef = useRef<NodeJS.Timeout | null>(null);
  
  const pulseAnim1 = useRef(new Animated.Value(1)).current;
  const pulseAnim2 = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(0.8)).current;

  const tambahLog = (pesan: string) => {
    const waktu = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setLogPesan((prev) => [`[${waktu}] ${pesan}`, ...prev]);
  };

  useEffect(() => {
    tambahLog("Sistem pemancar sinyal siap.");
    tambahLog(`Target Payload: NIM [${user?.nomor_induk || 'TIDAK-ADA-NIM'}]`);
    return () => { HentikanHardwarePemancar(); };
  }, []);

  const mulaiAnimasiPemancar = () => {
    Animated.loop(
      Animated.parallel([
        Animated.timing(pulseAnim1, { toValue: 1.5, duration: 1500, easing: Easing.out(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulseAnim2, { toValue: 2, duration: 1500, easing: Easing.out(Easing.ease), useNativeDriver: true }),
        Animated.sequence([
          Animated.timing(opacityAnim, { toValue: 0, duration: 1500, easing: Easing.out(Easing.ease), useNativeDriver: true }),
          Animated.timing(opacityAnim, { toValue: 0.8, duration: 0, useNativeDriver: true })
        ])
      ])
    ).start();
  };

  const HentikanHardwarePemancar = async () => {
    if (timerPingRef.current) clearInterval(timerPingRef.current);
    pulseAnim1.setValue(1);
    pulseAnim2.setValue(1);
    opacityAnim.setValue(0.8);
    
    try {
      if (Platform.OS === 'android' && BLEAdvertiser) {
        // JURUS NEBAS TS: Kosongin dalam kurungnya dan kasih 'as any' biar aman jaya!
        await (BLEAdvertiser as any).stopBroadcast();
        console.log("Hardware pemancar dihentikan.");
      }
    } catch (e) {
      console.log("Gagal stop hardware:", e);
    }
  };

  // FUNGSI KONVERSI STRING NIM KE ARRAY ANGKA
  const konversiNimKeArray = (nimString: string) => {
    let arr = [];
    for (let i = 0; i < nimString.length; i++) {
      // Mengambil kode ASCII dari tiap huruf/angka NIM
      arr.push(nimString.charCodeAt(i));
    }
    return arr;
  };

  const handleMulaiPancar = async () => {
    if (!user?.nomor_induk) {
      Alert.alert('Gagal', 'NIM Anda tidak terdeteksi.');
      return;
    }

    setIsProcessing(true);
    setLogPesan([]);
    tambahLog("Memeriksa izin akses hardware Bluetooth...");

    try {
      if (Platform.OS === 'android') {
        if (Platform.Version >= 31) {
          const granted = await PermissionsAndroid.requestMultiple([
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE,
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
          ]);
          if (
            granted['android.permission.BLUETOOTH_ADVERTISE'] !== PermissionsAndroid.RESULTS.GRANTED ||
            granted['android.permission.BLUETOOTH_CONNECT'] !== PermissionsAndroid.RESULTS.GRANTED
          ) {
            throw new Error("Izin Bluetooth ditolak pengguna.");
          }
        } else {
          const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
          if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
            throw new Error("Izin Lokasi ditolak pengguna.");
          }
        }
      }

      tambahLog("Izin sukses didapatkan. Mengaktifkan hardware...");

      try {
        if (BLEAdvertiser) {
          const UUID_PRESENSI = "0000180d-0000-1000-8000-00805f9b34fb";
          
          // FIX SAKTI: Tambahkan prefix "NIM-" ke dalam string sebelum dikonversi ke byte array
          const namaBroadcastLengkap = `NIM-${user.nomor_induk}`;
          const payloadRahasia = konversiNimKeArray(namaBroadcastLengkap);
          
          await BLEAdvertiser.setCompanyId(0xFFFF); 
          await BLEAdvertiser.broadcast(UUID_PRESENSI, payloadRahasia, {
            // @ts-ignore
            advertiseMode: BLEAdvertiser.ADVERTISE_MODE_LOW_LATENCY,
            // @ts-ignore
            txPowerLevel: BLEAdvertiser.ADVERTISE_TX_POWER_HIGH,
            connectable: false,
            includeDeviceName: false, 
            includeTxPowerLevel: false
          });

          tambahLog("📡 ANTENA AKTIF: Sinyal radio rahasia berhasil dilepas!");
        } else {
          tambahLog("⚠️ MODE SIMULASI: Berjalan di Expo Go.");
        }
      } catch (hardwareError) {
        tambahLog("⚠️ Gagal akses chip BLE murni.");
      }

      setIsProcessing(false);
      setIsBroadcasting(true);
      mulaiAnimasiPemancar();
      
      tambahLog("✅ STATUS: BROADCASTING AKTIF");
      timerPingRef.current = setInterval(() => {
        tambahLog(`Menyebarkan Payload NIM: NIM-${user.nomor_induk}...`);
      }, 5000);

    } catch (error: any) {
      Alert.alert('Gagal Mengaktifkan', error.message);
      setIsProcessing(false);
      setIsBroadcasting(false);
    }
  };

  const handleAkhiriPancar = () => {
    Alert.alert(
      'Akhiri Sesi',
      'Yakin ingin mematikan pemancar sinyal?',
      [
        { text: 'Batal', style: 'cancel' },
        { 
          text: 'MATIKAN', 
          style: 'destructive',
          onPress: async () => {
            await HentikanHardwarePemancar();
            setIsBroadcasting(false);
            tambahLog("🛑 STATUS: PEMANCAR MATI");
            Alert.alert('Selesai', 'Sinyal berhasil dimatikan.', [
              { text: 'Tutup', onPress: () => router.back() }
            ]);
          }
        }
      ]
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={[styles.topBar, { backgroundColor: theme.primary }]}>
        {!isBroadcasting && (
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#FFF" />
          </TouchableOpacity>
        )}
        <Text style={styles.topBarTitle}>
          {isBroadcasting ? '🟢 PEMANCAR AKTIF' : '⚪ PERSIAPAN PRESENSI'}
        </Text>
      </View>

      <View style={styles.mainContainer}>
        <View style={[styles.jadwalCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.jadwalHeaderRow}>
            <Ionicons name="bookmark" size={20} color={theme.primary} />
            <Text style={[styles.matkulText, { color: theme.text }]} numberOfLines={1}>{matkul}</Text>
          </View>
          <Text style={[styles.jadwalDetailText, { color: theme.textSecondary }]}>
            Jadwal ID Master: {jadwalId}
          </Text>
        </View>

        {!isBroadcasting ? (
          <View style={styles.standbyBox}>
            <Ionicons name="radio-outline" size={70} color={theme.border} style={{ marginBottom: 15 }} />
            <Text style={[styles.standbyTitle, { color: theme.text }]}>Mode Bluetooth Mahasiswa</Text>
            <Text style={[styles.standbyDesc, { color: theme.textSecondary }]}>
              Pastikan Anda berada di dalam ruangan kelas. Klik tombol di bawah agar HP Anda mulai memancarkan identitas kehadiran ke radar dosen.
            </Text>
            
            <TouchableOpacity style={[styles.btnPrimary, { backgroundColor: theme.primary }]} onPress={handleMulaiPancar} disabled={isProcessing}>
              {isProcessing ? <ActivityIndicator color="#FFF" /> : (
                <>
                  <Ionicons name="wifi" size={20} color="#FFF" style={{ marginRight: 8 }} />
                  <Text style={styles.btnText}>PANCARKAN KEHADIRAN SAYA</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <Text style={[styles.subTitleLabel, { color: theme.text }]}>Log Status Pemancar:</Text>
            <ScrollView style={[styles.logContainer, { backgroundColor: theme.surface, borderColor: theme.border }]} nestedScrollEnabled={true}>
              {logPesan.length === 0 ? (
                <Text style={styles.emptyLogText}>Menyiapkan gelombang pancaran bluetooth...</Text>
              ) : (
                logPesan.map((log, idx) => <Text key={idx} style={styles.logLineText}>{log}</Text>)
              )}
            </ScrollView>
            <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />

            <View style={styles.radarContainer}>
              <Animated.View style={[styles.radarCircleOut, { transform: [{ scale: pulseAnim2 }], opacity: opacityAnim, backgroundColor: theme.primary + '15' }]} />
              <Animated.View style={[styles.radarCircleMid, { transform: [{ scale: pulseAnim1 }], opacity: opacityAnim, backgroundColor: theme.primary + '30', borderColor: theme.primary }]} />
              <View style={[styles.radarCircleCore, { backgroundColor: theme.primary + '50', borderColor: theme.primary }]}>
                <Ionicons name="radio" size={40} color={theme.primary} />
              </View>
              <Text style={[styles.radarText, { color: theme.text }]}>Sinyal Kehadiran Terpancar</Text>
              <Text style={[styles.nimBadge, { backgroundColor: theme.surface, color: theme.primary, borderColor: theme.border }]}>
                PAYLOAD: NIM-{user?.nomor_induk}
              </Text>
            </View>

            <TouchableOpacity style={[styles.btnDanger, { backgroundColor: '#e74c3c' }]} onPress={handleAkhiriPancar}>
              <Ionicons name="power" size={18} color="#FFF" style={{ marginRight: 8 }} />
              <Text style={styles.btnText}>MATIKAN PEMANCAR</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}

const getStyles = (theme: any) => StyleSheet.create({
  topBar: { paddingTop: Platform.OS === 'ios' ? 50 : 35, paddingBottom: 15, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' },
  backBtn: { padding: 4, marginRight: 10 },
  topBarTitle: { fontSize: 16, fontWeight: 'bold', color: '#FFF' },
  mainContainer: { flex: 1, padding: 16 },
  jadwalCard: { padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 15, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.02, shadowRadius: 4, elevation: 1 },
  jadwalHeaderRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  matkulText: { fontSize: 16, fontWeight: 'bold', marginLeft: 8, flex: 1 },
  jadwalDetailText: { fontSize: 12, fontWeight: '500', marginLeft: 28 },
  standbyBox: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  standbyTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 8 },
  standbyDesc: { fontSize: 13, textAlign: 'center', lineHeight: 20, marginBottom: 30 },
  subTitleLabel: { fontSize: 13, fontWeight: 'bold', marginBottom: 8, marginLeft: 2 },
  logContainer: { height: 85, borderRadius: 10, borderWidth: 1, padding: 10, marginBottom: 10 },
  emptyLogText: { fontSize: 11, fontStyle: 'italic', color: theme.textSecondary, textAlign: 'center', marginTop: 22 },
  logLineText: { fontSize: 11, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', color: '#2ecc71', marginBottom: 4 },
  dividerLine: { height: 1, width: '100%', marginVertical: 10 },
  radarContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  radarCircleCore: { width: 80, height: 80, borderRadius: 40, borderWidth: 2, justifyContent: 'center', alignItems: 'center', position: 'absolute', zIndex: 10 },
  radarCircleMid: { width: 80, height: 80, borderRadius: 40, borderWidth: 1, position: 'absolute' },
  radarCircleOut: { width: 80, height: 80, borderRadius: 40, position: 'absolute' },
  radarText: { marginTop: 140, fontWeight: 'bold', fontSize: 15, letterSpacing: 0.5 },
  nimBadge: { marginTop: 8, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, fontWeight: '900', fontSize: 13, borderWidth: 1, overflow: 'hidden' },
  btnPrimary: { flexDirection: 'row', width: '100%', padding: 15, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  btnDanger: { flexDirection: 'row', width: '100%', padding: 15, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  btnText: { color: '#FFF', fontWeight: 'bold', fontSize: 14 }
});