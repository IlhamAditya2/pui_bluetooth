import React, { useState } from 'react';
import { 
  StyleSheet, SafeAreaView, View, Text, TouchableOpacity, 
  TextInput, Alert, ActivityIndicator, useColorScheme,
  KeyboardAvoidingView, Platform, TouchableWithoutFeedback, 
  Keyboard, ScrollView
} from 'react-native';
import { apiService } from '../services/api';
import { COLORS, FONTS, LAYOUT } from '../constants/theme';
import { router } from 'expo-router';
import { useAuth } from '../context/AuthContext';

export default function LoginScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const theme = isDark ? COLORS.dark : COLORS.light;
  const styles = getStyles(theme);

  const { login } = useAuth(); // Ambil fungsi login dari brankas (context)
  
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Harap isi semua kolom!');
      return;
    }

    setLoading(true);
    const result = await apiService.request('/login', 'POST', { email, password });
    setLoading(false);

    if (result.ok) {
      // 1. Simpan data ke Context
      login(result.data.user, result.data.token);
      
      // 2. Redirect/Pindah paksa ke halaman Tab berdasarkan Role
      if (result.data.user.role === 'admin') {
         router.replace('/(tabs)/Adminindex');
      } else if (result.data.user.role === 'dosen') {
         router.replace('/(tabs)/Dosenindex');
      } else {
          router.replace('/(tabs)/Mahasiswaindex');
      }
    } else {
      Alert.alert('Login Gagal', result.data.message || 'Periksa kembali akun Anda.');
    }
  };

  return (
    <TouchableWithoutFeedback onPress={() => Platform.OS !== 'web' && Keyboard.dismiss()}>
      <SafeAreaView style={[LAYOUT.containerWrapper, { backgroundColor: theme.background }]}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, width: '100%' }}>
          <ScrollView contentContainerStyle={styles.loginScrollContent} keyboardShouldPersistTaps="handled">
            <View style={styles.loginCard}>
              <View style={styles.logoCircle}>
                <Text style={styles.logoText}>BT</Text>
              </View>
              <Text style={styles.title}>Sistem Presensi</Text>
              <Text style={styles.subtitle}>Login dengan akun terdaftar</Text>

              <TextInput
                style={styles.input}
                placeholder="Masukkan Email"
                placeholderTextColor={theme.textSecondary}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />

              <TextInput
                style={styles.input}
                placeholder="Masukkan Password"
                placeholderTextColor={theme.textSecondary}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />

              {loading ? (
                <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 10 }} />
              ) : (
                <TouchableOpacity style={styles.button} onPress={handleLogin} activeOpacity={0.8}>
                  <Text style={styles.buttonText}>MASUK SEKARANG</Text>
                </TouchableOpacity>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}

const getStyles = (theme: typeof COLORS.light) => StyleSheet.create({
  loginScrollContent: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  loginCard: {
    width: '100%', maxWidth: 400, padding: 32, backgroundColor: theme.surface,
    borderRadius: 16, borderWidth: 1, borderColor: theme.border,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12 },
      android: { elevation: 5 },
      web: { boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.05)' }
    }),
  },
  logoCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: theme.primary, justifyContent: 'center', alignItems: 'center', alignSelf: 'center', marginBottom: 16 },
  logoText: { color: theme.onPrimary, fontSize: FONTS.h2, fontWeight: 'bold' },
  title: { fontSize: FONTS.h1, fontWeight: 'bold', color: theme.text, textAlign: 'center', marginBottom: 4 },
  subtitle: { fontSize: FONTS.body, color: theme.textSecondary, textAlign: 'center', marginBottom: 32 },
  input: { backgroundColor: theme.background, borderWidth: 1, borderColor: theme.border, padding: 16, borderRadius: 8, marginBottom: 16, fontSize: FONTS.body, color: theme.text },
  button: { backgroundColor: theme.primary, padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  buttonText: { color: theme.onPrimary, fontWeight: 'bold', fontSize: FONTS.body }
});