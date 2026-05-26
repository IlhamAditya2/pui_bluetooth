import React, { useState } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, ScrollView, 
  Keyboard, TouchableWithoutFeedback, useColorScheme, 
  StyleSheet, KeyboardAvoidingView, Platform, Alert, ActivityIndicator
} from 'react-native';
import { COLORS } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { apiService } from '../../services/api';

export default function AdminKelolaScreen() {
  const theme = useColorScheme() === 'dark' ? COLORS.dark : COLORS.light;
  const { token } = useAuth();
  
  const [activeTab, setActiveTab] = useState('dosen');
  const [isLoading, setIsLoading] = useState(false);

  // === 1. STATE INPUTAN DOSEN (MURNI AKUN SAJA) ===
  const [formDosen, setFormDosen] = useState({
    name: '', email: '', nomor_induk: '', password: ''
  });

  // === 2. STATE INPUTAN MAHASISWA (MURNI AKUN SAJA) ===
  const [formMhs, setFormMhs] = useState({
    name: '', email: '', nomor_induk: '', password: ''
  });

  // === 3. STATE INPUTAN MATKUL ===
  const [formMatkul, setFormMatkul] = useState({
    kode_matkul: '', nama_matkul: '', sks: ''
  });

  // === FUNGSI SUBMIT KE DATABASE ===

  const handleSimpanDosen = async () => {
    if (!formDosen.name || !formDosen.email || !formDosen.nomor_induk || !formDosen.password) {
      Alert.alert('Gagal', 'Semua kolom data Dosen wajib diisi!');
      return;
    }
    setIsLoading(true);

    // Tembak Route API Bikin Akun Dosen
    const resultUser = await apiService.request('/admin/users', 'POST', {
      name: formDosen.name,
      email: formDosen.email,
      password: formDosen.password,
      nomor_induk: formDosen.nomor_induk,
      role: 'dosen'
    }, token!);

    setIsLoading(false);

    if (resultUser.ok) {
      Alert.alert('Sukses', 'Akun Dosen berhasil dibuat! Silakan atur jadwal di menu Daftar.');
      setFormDosen({name: '', email: '', nomor_induk: '', password: ''});
    } else {
      Alert.alert('Error', resultUser.data.message || 'Terjadi kesalahan saat membuat akun');
    }
  };

  const handleSimpanMahasiswa = async () => {
    if (!formMhs.name || !formMhs.email || !formMhs.nomor_induk || !formMhs.password) {
      Alert.alert('Gagal', 'Semua kolom data Mahasiswa wajib diisi!');
      return;
    }
    setIsLoading(true);

    // Tembak Route API Bikin Akun Mahasiswa
    const resultUser = await apiService.request('/admin/users', 'POST', {
      name: formMhs.name,
      email: formMhs.email,
      password: formMhs.password,
      nomor_induk: formMhs.nomor_induk,
      role: 'mahasiswa'
    }, token!);

    setIsLoading(false);

    if (resultUser.ok) {
      Alert.alert('Sukses', 'Akun Mahasiswa berhasil dibuat! Silakan isi KRS di menu Daftar.');
      setFormMhs({name: '', email: '', nomor_induk: '', password: ''});
    } else {
      Alert.alert('Error', resultUser.data.message || 'Terjadi kesalahan saat membuat akun');
    }
  };

  const handleSimpanMatkul = async () => {
    if (!formMatkul.kode_matkul || !formMatkul.nama_matkul || !formMatkul.sks) {
      Alert.alert('Gagal', 'Semua kolom Mata Kuliah wajib diisi!');
      return;
    }
    setIsLoading(true);

    // Tembak Route API Bikin Matkul
    const result = await apiService.request('/admin/matkul', 'POST', {
      kode_matkul: formMatkul.kode_matkul,
      nama_matkul: formMatkul.nama_matkul,
      sks: formMatkul.sks
    }, token!);
    
    setIsLoading(false);

    if (result.ok) {
      Alert.alert('Sukses', 'Mata Kuliah baru berhasil ditambahkan!');
      setFormMatkul({kode_matkul: '', nama_matkul: '', sks: ''});
    } else {
      Alert.alert('Error', result.data.message || 'Terjadi kesalahan saat menambah matkul');
    }
  };

  // --- KOMPONEN FORM DOSEN ---
  const renderFormDosen = () => (
    <View style={[styles.formContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>Buat Akun Dosen Baru</Text>
      <TextInput value={formDosen.name} onChangeText={(txt) => setFormDosen({...formDosen, name: txt})} placeholder="Nama Lengkap dengan Gelar" placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />
      <TextInput value={formDosen.email} onChangeText={(txt) => setFormDosen({...formDosen, email: txt})} placeholder="Email Institusi" keyboardType="email-address" autoCapitalize="none" placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />
      <TextInput value={formDosen.nomor_induk} onChangeText={(txt) => setFormDosen({...formDosen, nomor_induk: txt})} placeholder="NIDN / NIP" keyboardType="numeric" placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />
      <TextInput value={formDosen.password} onChangeText={(txt) => setFormDosen({...formDosen, password: txt})} placeholder="Password Sementara" secureTextEntry placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />
      
      <TouchableOpacity style={[styles.btn, { backgroundColor: theme.primary }]} onPress={handleSimpanDosen} disabled={isLoading}>
        {isLoading ? <ActivityIndicator color={theme.onPrimary} /> : <Text style={{ fontWeight: 'bold', color: theme.onPrimary }}>SIMPAN AKUN DOSEN</Text>}
      </TouchableOpacity>
    </View>
  );

  // --- KOMPONEN FORM MAHASISWA ---
  const renderFormMahasiswa = () => (
    <View style={[styles.formContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>Buat Akun Mahasiswa Baru</Text>
      <TextInput value={formMhs.name} onChangeText={(txt) => setFormMhs({...formMhs, name: txt})} placeholder="Nama Lengkap Mahasiswa" placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />
      <TextInput value={formMhs.email} onChangeText={(txt) => setFormMhs({...formMhs, email: txt})} placeholder="Email Mahasiswa" keyboardType="email-address" autoCapitalize="none" placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />
      <TextInput value={formMhs.nomor_induk} onChangeText={(txt) => setFormMhs({...formMhs, nomor_induk: txt})} placeholder="NIM" keyboardType="numeric" placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />
      <TextInput value={formMhs.password} onChangeText={(txt) => setFormMhs({...formMhs, password: txt})} placeholder="Password Sementara" secureTextEntry placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />

      <TouchableOpacity style={[styles.btn, { backgroundColor: COLORS.light.success || '#2ecc71' }]} onPress={handleSimpanMahasiswa} disabled={isLoading}>
        {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={{ fontWeight: 'bold', color: '#fff' }}>SIMPAN AKUN MAHASISWA</Text>}
      </TouchableOpacity>
    </View>
  );

  // --- KOMPONEN FORM MATKUL ---
  const renderFormMatkul = () => (
    <View style={[styles.formContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>Input Mata Kuliah Baru</Text>
      <TextInput value={formMatkul.kode_matkul} onChangeText={(txt) => setFormMatkul({...formMatkul, kode_matkul: txt})} placeholder="Kode Matkul (Contoh: MK001)" placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />
      <TextInput value={formMatkul.nama_matkul} onChangeText={(txt) => setFormMatkul({...formMatkul, nama_matkul: txt})} placeholder="Nama Mata Kuliah" placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />
      <TextInput value={formMatkul.sks} onChangeText={(txt) => setFormMatkul({...formMatkul, sks: txt})} placeholder="Jumlah SKS" keyboardType="numeric" placeholderTextColor={theme.textSecondary} style={[styles.input, { backgroundColor: theme.background, color: theme.text }]} />
      
      <TouchableOpacity style={[styles.btn, { backgroundColor: '#3498db' }]} onPress={handleSimpanMatkul} disabled={isLoading}>
        {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={{ fontWeight: 'bold', color: '#fff' }}>SIMPAN MATA KULIAH</Text>}
      </TouchableOpacity>
    </View>
  );

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, backgroundColor: theme.background }}>
        
        {/* Header Tab Geser */}
        <View style={[styles.headerContainer, { backgroundColor: theme.primary }]}>
          
          <View style={[styles.tabContainer, { backgroundColor: theme.primaryDark || '#E5B41A' }]}>
            
            <TouchableOpacity 
              style={[styles.tabButton, activeTab === 'dosen' && { backgroundColor: theme.surface }]}
              onPress={() => setActiveTab('dosen')}
            >
              <Text style={[styles.tabText, activeTab === 'dosen' ? { color: theme.primary } : { color: theme.onPrimary }]}>Dosen</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.tabButton, activeTab === 'mahasiswa' && { backgroundColor: theme.surface }]}
              onPress={() => setActiveTab('mahasiswa')}
            >
              <Text style={[styles.tabText, activeTab === 'mahasiswa' ? { color: theme.primary } : { color: theme.onPrimary }]}>Mahasiswa</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.tabButton, activeTab === 'matkul' && { backgroundColor: theme.surface }]}
              onPress={() => setActiveTab('matkul')}
            >
              <Text style={[styles.tabText, activeTab === 'matkul' ? { color: theme.primary } : { color: theme.onPrimary }]}>Matkul</Text>
            </TouchableOpacity>

          </View>
        </View>

        <ScrollView 
          style={{ flex: 1 }} 
          contentContainerStyle={{ padding: 20, paddingBottom: 100 }} 
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {activeTab === 'dosen' && renderFormDosen()}
          {activeTab === 'mahasiswa' && renderFormMahasiswa()}
          {activeTab === 'matkul' && renderFormMatkul()}
        </ScrollView>

      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1E293B',
    marginBottom: 20,
    textAlign: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    borderRadius: 15,
    padding: 4,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabText: {
    fontWeight: 'bold',
    fontSize: 14,
  },
  formContainer: {
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: 'transparent', 
  },
  btn: {
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  }
});