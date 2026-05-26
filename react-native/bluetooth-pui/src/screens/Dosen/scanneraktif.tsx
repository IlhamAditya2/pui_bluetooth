import React, { useState, useEffect, useRef } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, ScrollView, 
  Alert, Platform, ActivityIndicator, useColorScheme,
  PermissionsAndroid
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { apiService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../constants/theme';

// JURUS PAMUNGKAS: Kita buang ble-manager cacat, kita pakai PLX!
import { BleManager } from 'react-native-ble-plx';

// Inisialisasi PLX Manager di luar komponen agar tidak kerender ulang
const blePlxManager = new BleManager();

interface MahasiswaAbsen {
  id: number;
  detail_id?: number; 
  nama: string;
  nim: string;
  detik_konek: number; 
  status_validasi: 'hadir' | 'alpa' | 'pending';
  isAktifUdara: boolean; 
}

export default function ScannerAktifScreen() {
  const theme = useColorScheme() === 'dark' ? COLORS.dark : COLORS.light;
  const styles = getStyles(theme);
  const { token } = useAuth();
  
  const { id: jadwalId, matkul } = useLocalSearchParams(); 

  const [isScanning, setIsScanning] = useState(false);
  const [isValidationPhase, setIsValidationPhase] = useState(false); 
  const [isProcessing, setIsProcessing] = useState(false);
  const [sesiId, setSesiId] = useState<number | null>(null);
  
  const [logPesan, setLogPesan] = useState<string[]>([]);
  const [mahasiswaHadir, setMahasiswaHadir] = useState<MahasiswaAbsen[]>([]);
  
  // Keranjang penampung sinyal mhs yang beneran aktif di udara saat ini
  const nimsTertangkapRef = useRef<Set<string>>(new Set());
  
  // Memori log UI biar log di layar HP dosen ga spam kedip-kedip untuk NIM yang sama
  const nimsPernahTertangkapUIRef = useRef<Set<string>>(new Set());

  const timerSyncRef = useRef<NodeJS.Timeout | null>(null);
  const timerWaktuRef = useRef<NodeJS.Timeout | null>(null);

  const tambahLog = (pesan: string) => {
    const waktu = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setLogPesan((prev) => [`[${waktu}] ${pesan}`, ...prev]);
  };

  // Bersihkan hardware saat keluar dari screen
  useEffect(() => {
    return () => {
      HentikanSemuaTimerDanRadar();
    };
  }, []);

  const HentikanSemuaTimerDanRadar = () => {
    if (timerSyncRef.current) clearInterval(timerSyncRef.current);
    if (timerWaktuRef.current) clearInterval(timerWaktuRef.current);
    
    try {
      blePlxManager.stopDeviceScan();
    } catch (e) {
      console.log("Gagal stop device scan");
    }
  };

  // =========================================================================
  // 1. TOMBOL: AKTIFKAN SCANNER + REQUEST PERMISSIONS ANDROID
  // =========================================================================
  const handleAktifkanScanner = async () => {
    setIsProcessing(true);
    setLogPesan([]);
    tambahLog("Memeriksa izin akses radar Bluetooth Android...");

    try {
      if (Platform.OS === 'android') {
        if (Platform.Version >= 31) {
          const granted = await PermissionsAndroid.requestMultiple([
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          ]);
          if (
            granted['android.permission.BLUETOOTH_SCAN'] !== PermissionsAndroid.RESULTS.GRANTED ||
            granted['android.permission.BLUETOOTH_CONNECT'] !== PermissionsAndroid.RESULTS.GRANTED
          ) {
            throw new Error("Izin pemindaian Bluetooth ditolak oleh pengguna.");
          }
        } else {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
          );
          if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
            throw new Error("Izin lokasi murni ditolak oleh pengguna.");
          }
        }
      }

      tambahLog("Izin disetujui. Membuka sesi presensi ke server Laravel...");

      const res = await apiService.request('/presensi/buka', 'POST', { jadwal_id: jadwalId }, token!);
      setIsProcessing(false);

      if (res.ok) {
        const newSesiId = res.data.sesi_id || res.data.data?.id;
        setSesiId(newSesiId);
        setIsScanning(true);
        setIsValidationPhase(false);
        tambahLog(`SUKSES: Sesi #${newSesiId} terbuka. Radar PLX aktif.`);
        
        mulaiHardwareScanning();
        mulaiLoopSinkronisasiLaravel(newSesiId);
        mulaiLiveTimerWaktu();
      } else {
        throw new Error(res.data?.message || 'Gagal membuka presensi di server.');
      }

    } catch (error: any) {
      tambahLog(`❌ ERROR: ${error.message}`);
      Alert.alert('Gagal Mengaktifkan', error.message);
      setIsProcessing(false);
    }
  };

  // =========================================================================
  // 2. MODUL PLX: MENANGKAP STRINGS "NIM-xxxxxx" DARI UDARA (SCANNER ABADI)
  // =========================================================================
  const mulaiHardwareScanning = () => {
    nimsTertangkapRef.current.clear(); 
    nimsPernahTertangkapUIRef.current.clear();
    tambahLog("📡 Radar BLE PLX mencari sinyal lokal...");

    // Hanya panggil startDeviceScan SEKALI saja di awal biar aman dari crash driver OS
    blePlxManager.startDeviceScan(null, { allowDuplicates: true }, (error, device) => {
      if (error) {
        console.log("Error scan PLX:", error.message);
        return; 
      }

      const namaDevice = device?.name || device?.localName || "";
      
      if(namaDevice) console.log("PLX Nangkep Nama:", namaDevice);

      if (namaDevice.toUpperCase().startsWith("NIM-")) {
        const extractedNim = namaDevice.split('-')[1]; 
        
        if (extractedNim) {
          nimsTertangkapRef.current.add(extractedNim);
          
          // RE-CONNECT INSTAN: Langsung paksa UI nyala begitu sinyal radio masuk jangkauan antena
          setMahasiswaHadir((prevList) => 
            prevList.map((mhs) => mhs.nim === extractedNim ? { ...mhs, isAktifUdara: true } : mhs)
          );
          
          if (!nimsPernahTertangkapUIRef.current.has(extractedNim)) {
            nimsPernahTertangkapUIRef.current.add(extractedNim);
            tambahLog(`🚨 Sinyal Radio Tertangkap -> NIM: ${extractedNim}`);
          }
        }
      }
    });
  };

  // =========================================================================
  // 3. LOOP SINKRONISASI LARAVEL: Mengirim Hasil Tangkapan Setiap 8 Detik
  // =========================================================================
  const mulaiLoopSinkronisasiLaravel = (idSesiAktif: number) => {
    timerSyncRef.current = setInterval(async () => {
      let listNims = Array.from(nimsTertangkapRef.current);
      
      // Bersihkan keranjang detik ini biar jendela berikutnya murni sinyal baru
      nimsTertangkapRef.current.clear();
      
      if (listNims.length > 0) {
        tambahLog(`🔄 Sinkronisasi server: Mengirim data ${listNims.length} NIM ke Laravel...`);
      } else {
        console.log("Sesi 8 detik kosong, memperbarui status jangkauan UI.");
      }

      // FIX AMAN DARI CRASH: Update status UI mhs yang kabur/mati tanpa mengganggu mesin radarnya
      setMahasiswaHadir((prevList) => {
        return prevList.map((mhs) => {
          const masihMemancar = listNims.includes(mhs.nim);
          if (mhs.isAktifUdara && !masihMemancar) {
            tambahLog(`⚠️ Sinyal Hilang (Keluar Kelas) -> NIM: ${mhs.nim}`);
          }
          return { ...mhs, isAktifUdara: masihMemancar };
        });
      });

      // Tembak API ke Laravel hanya jika ada NIM yang ketangkep
      if (listNims.length > 0) {
        try {
          const result = await apiService.request('/presensi/scan', 'POST', {
            sesi_id: idSesiAktif,
            scanned_bluetooth_ids: listNims 
          }, token!);

          if (result.ok && result.data?.hadir) {
            tambahLog(`✅ Sinkronisasi sukses. ${result.data.hadir.length} Mahasiswa sah di database.`);
            
            setMahasiswaHadir((prevList) => {
              return result.data.hadir.map((incomingMhs: any, index: number) => {
                const existingMhs = prevList.find(p => p.nim === incomingMhs.nim);
                return {
                  id: incomingMhs.id || index,
                  detail_id: incomingMhs.detail_id, 
                  nama: incomingMhs.name || incomingMhs.nama || 'Mahasiswa',
                  nim: incomingMhs.nim,
                  detik_konek: existingMhs ? existingMhs.detik_konek : 0,
                  status_validasi: existingMhs ? existingMhs.status_validasi : 'pending',
                  isAktifUdara: listNims.includes(incomingMhs.nim)
                };
              });
            });
          }
        } catch (error) {
          console.log("⚠️ Gangguan transmisi data ke server Laravel.");
        }
      }
    }, 8000); 
  };

  // Live timer 1 detik menyaring mhs yang beneran aktif memancar saja
  const mulaiLiveTimerWaktu = () => {
    timerWaktuRef.current = setInterval(() => {
      setMahasiswaHadir((prevList) => 
        prevList.map((mhs) => {
          if (mhs.isAktifUdara) {
            return { ...mhs, detik_konek: mhs.detik_konek + 1 };
          } else {
            return mhs; 
          }
        })
      );
    }, 1000);
  };

  const formatMenitDetik = (totalDetik: number) => {
    const menit = Math.floor(totalDetik / 60);
    const detik = totalDetik % 60;
    return `${menit.toString().padStart(2, '0')}:${detik.toString().padStart(2, '0')}`;
  };

  const handleTutupKelas = () => {
    Alert.alert(
      'Selesai Absensi',
      'Yakin ingin menonaktifkan scanner? Anda akan langsung masuk ke tahap validasi kehadiran mahasiswa.',
      [
        { text: 'Batal', style: 'cancel' },
        { 
          text: 'YA, TUTUP RADAR', 
          onPress: async () => {
            setIsProcessing(true);
            HentikanSemuaTimerDanRadar(); 
            tambahLog("Mengunci sesi perkuliahan di database...");

            const result = await apiService.request('/presensi/tutup', 'POST', { sesi_id: sesiId }, token!);
            setIsProcessing(false);

            if (result.ok) {
              tambahLog("🛑 Sesi radar dinonaktifkan. Tahap peninjauan dosen aktif.");
              setIsScanning(false);
              setIsValidationPhase(true); 
            } else {
              tambahLog("❌ Gagal mengunci sesi di server.");
              Alert.alert('Gagal', 'Sistem gagal menutup kelas.');
              if(sesiId) {
                mulaiHardwareScanning();
                mulaiLoopSinkronisasiLaravel(sesiId);
                mulaiLiveTimerWaktu();
              }
            }
          }
        }
      ]
    );
  };

  const handleAksiValidasiMhs = async (idx: number, statusBaru: 'hadir' | 'alpa') => {
    const mhs = mahasiswaHadir[idx];
    
    setMahasiswaHadir((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], status_validasi: statusBaru }; 
      return copy;
    });

    const targetId = mhs.detail_id || mhs.id; 

    if (targetId) {
      try {
        const res = await apiService.request(`/dosen/presensi/validasi/${targetId}`, 'POST', {
          status_kehadiran: statusBaru
        }, token!);
        
        if (!res.ok) {
          Alert.alert('Info', 'UI berubah, tapi server gagal menyimpan data.');
        }
      } catch (e) {
        Alert.alert('Error', 'Jaringan terputus ke server.');
      }
    }
  };

  const handleSelesaiValidasiTotal = () => {
    Alert.alert('Selesai Peninjauan', 'Seluruh data absensi mahasiswa kelas ini telah berhasil divalidasi.', [
      { text: 'Kembali Ke Menu Presensi', onPress: () => router.replace('/(tabs)/Dosenpresensi') }
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      
      <View style={[styles.topBar, { backgroundColor: theme.primary }]}>
        {!isScanning && !isValidationPhase && (
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#FFF" />
          </TouchableOpacity>
        )}
        <Text style={styles.topBarTitle}>
          {isScanning ? '🔴 RADAR ABSENSI AKTIF' : isValidationPhase ? '📋 VALIDASI KEHADIRAN' : '⚪ PERSIAPAN SCANNER'}
        </Text>
      </View>

      <View style={styles.mainContainer}>
        
        <View style={[styles.jadwalCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.jadwalHeaderRow}>
            <Ionicons name="bookmark" size={20} color={theme.primary} />
            <Text style={[styles.matkulText, { color: theme.text }]} numberOfLines={1}>{matkul}</Text>
          </View>
          <Text style={[styles.jadwalDetailText, { color: theme.textSecondary }]}>
            Jadwal ID Master: {jadwalId} {sesiId ? `• Sesi ID: ${sesiId}` : ''}
          </Text>
        </View>

        {!isScanning && !isValidationPhase && (
          <View style={styles.standbyBox}>
            <Ionicons name="bluetooth" size={70} color={theme.border} style={{ marginBottom: 15 }} />
            <Text style={[styles.standbyTitle, { color: theme.text }]}>Scanner Siap Dinyalakan</Text>
            <Text style={[styles.standbyDesc, { color: theme.textSecondary }]}>
              Klik tombol di bawah untuk membuka sesi mengajar dan mulai mencari pancaran bluetooth smartphone mahasiswa.
            </Text>
            <TouchableOpacity style={[styles.btnPrimary, { backgroundColor: theme.primary }]} onPress={handleAktifkanScanner} disabled={isProcessing}>
              {isProcessing ? <ActivityIndicator color="#FFF" /> : (
                <>
                  <Ionicons name="play" size={20} color="#FFF" style={{ marginRight: 8 }} />
                  <Text style={styles.btnText}>AKTIFKAN SCANNER KELAS</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {(isScanning || isValidationPhase) && (
          <>
            <Text style={[styles.subTitleLabel, { color: theme.text }]}>Log Deteksi Radar:</Text>
            <ScrollView style={[styles.logContainer, { backgroundColor: theme.surface, borderColor: theme.border }]} nestedScrollEnabled={true}>
              {logPesan.length === 0 ? (
                <Text style={styles.emptyLogText}>Menunggu gelombang pancaran bluetooth pertama...</Text>
              ) : (
                logPesan.map((log, idx) => <Text key={idx} style={styles.logLineText}>{log}</Text>)
              )}
            </ScrollView>

            <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />

            <Text style={[styles.subTitleLabel, { color: theme.text }]}>
              Daftar Mahasiswa Masuk Kelas ({mahasiswaHadir.length})
            </Text>

            <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
              {mahasiswaHadir.length === 0 ? (
                <View style={styles.emptyMhsArea}>
                  <ActivityIndicator size="small" color={theme.primary} style={{ marginBottom: 10 }} />
                  <Text style={{ color: theme.textSecondary, fontSize: 13, fontStyle: 'italic' }}>
                    Belum ada mahasiswa terdeteksi di dalam ruangan...
                  </Text>
                </View>
              ) : (
                mahasiswaHadir.map((mhs, index) => {
                  const isSudahDivalidasi = mhs.status_validasi === 'hadir' || mhs.status_validasi === 'alpa';
                  const isHadir = mhs.status_validasi === 'hadir';

                  return (
                    <View key={mhs.id} style={[styles.mhsCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                      <View style={[styles.avatarCircle, { backgroundColor: theme.primary + '15' }]}>
                        <Ionicons name="person" size={18} color={theme.primary} />
                      </View>
                      
                      <View style={{ flex: 1, marginRight: 10 }}>
                        <Text style={[styles.mhsNameText, { color: theme.text }]} numberOfLines={1}>{mhs.nama}</Text>
                        <Text style={{ color: theme.textSecondary, fontSize: 12 }}>{mhs.nim}</Text>
                      </View>

                      {!isSudahDivalidasi && (
                        <View style={[
                          styles.timerBadge, 
                          { backgroundColor: mhs.isAktifUdara ? theme.primary + '12' : '#e74c3c15' }
                        ]}>
                          <Ionicons 
                            name={mhs.isAktifUdara ? "time" : "alert-circle"} 
                            size={12} 
                            color={mhs.isAktifUdara ? theme.primary : '#e74c3c'} 
                            style={{ marginRight: 4 }} 
                          />
                          <Text style={[
                            styles.timerText, 
                            { color: mhs.isAktifUdara ? theme.primary : '#e74c3c', fontSize: mhs.isAktifUdara ? 11 : 9 }
                          ]}>
                            {mhs.isAktifUdara ? formatMenitDetik(mhs.detik_konek) : 'DILUAR JANGKAUAN'}
                          </Text>
                        </View>
                      )}

                      {isValidationPhase && !isSudahDivalidasi && (
                        <View style={styles.actionValidationGroup}>
                          <TouchableOpacity 
                            style={[styles.actionMiniBtn, { backgroundColor: theme.background }]} 
                            onPress={() => handleAksiValidasiMhs(index, 'hadir')}
                          >
                            <Ionicons name="checkmark" size={16} color={theme.textSecondary} />
                          </TouchableOpacity>
                          
                          <TouchableOpacity 
                            style={[styles.actionMiniBtn, { backgroundColor: theme.background }]} 
                            onPress={() => handleAksiValidasiMhs(index, 'alpa')}
                          >
                            <Ionicons name="close" size={16} color={theme.textSecondary} />
                          </TouchableOpacity>
                        </View>
                      )}

                      {isValidationPhase && isSudahDivalidasi && (
                        <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, backgroundColor: isHadir ? '#2ecc7120' : '#e74c3c20' }}>
                          <Text style={{ fontSize: 12, fontWeight: 'bold', color: isHadir ? '#2ecc71' : '#e74c3c' }}>
                            {mhs.status_validasi.toUpperCase()}
                          </Text>
                        </View>
                      )}
                    </View>
                  );
                })
              )}
            </ScrollView>

            {isScanning && (
              <TouchableOpacity style={[styles.btnDanger, { backgroundColor: '#e74c3c' }]} onPress={handleTutupKelas} disabled={isProcessing}>
                {isProcessing ? <ActivityIndicator color="#FFF" /> : (
                  <>
                    <Ionicons name="square" size={18} color="#FFF" style={{ marginRight: 8 }} />
                    <Text style={styles.btnText}>SELESAI ABSENSI (TUTUP RADAR)</Text>
                  </>
                )}
              </TouchableOpacity>
            )}

            {isValidationPhase && (
              <TouchableOpacity style={[styles.btnSuccess, { backgroundColor: '#2ecc71' }]} onPress={handleSelesaiValidasiTotal}>
                <Ionicons name="cloud-upload" size={18} color="#FFF" style={{ marginRight: 8 }} />
                <Text style={styles.btnText}>SIMPAN DATA PRESENSI TOTAL</Text>
              </TouchableOpacity>
            )}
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
  emptyMhsArea: { alignItems: 'center', marginTop: 40 },
  mhsCard: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, borderWidth: 1, marginBottom: 8 },
  avatarCircle: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  mhsNameText: { width: '100%', fontSize: 14, fontWeight: 'bold' },
  timerBadge: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4, paddingHorizontal: 8, borderRadius: 6, marginRight: 5, minWidth: 110, justifyContent: 'center' },
  timerText: { fontSize: 11, fontWeight: 'bold', fontFamily: 'monospace' },
  actionValidationGroup: { flexDirection: 'row', gap: 6, marginLeft: 4 },
  actionMiniBtn: { width: 30, height: 30, borderRadius: 8, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: theme.border },
  btnPrimary: { flexDirection: 'row', width: '100%', padding: 15, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  btnDanger: { flexDirection: 'row', width: '100%', padding: 15, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  btnSuccess: { flexDirection: 'row', width: '100%', padding: 15, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  btnText: { color: '#FFF', fontWeight: 'bold', fontSize: 14 }
});