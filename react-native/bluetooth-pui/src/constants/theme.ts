import { Platform, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

export const isLargeScreen = width > 768;

export const COLORS = {
  light: {
    primary: '#FFC81E', 
    primaryDark: '#E5B41A',
    background: '#F4F6F8', // Abu-abu terang
    surface: '#FFFFFF', // Putih
    text: '#1E293B', // Hitam kebiruan
    textSecondary: '#64748B',
    success: '#22C55E',
    danger: '#EF4444',
    border: '#E2E8F0',
    onPrimary: '#1E293B', // Teks di atas warna kuning (tetap gelap biar kontras)
  },
  dark: {
    primary: '#FFC81E', 
    primaryDark: '#E5B41A',
    background: '#0F172A', // Biru Navy sangat gelap
    surface: '#1E293B', // Biru Navy sedikit terang buat Card
    text: '#F8FAFC', // Putih terang
    textSecondary: '#94A3B8',
    success: '#22C55E',
    danger: '#EF4444',
    border: '#334155',
    onPrimary: '#1E293B', // Teks di atas warna kuning tetap gelap
  }
};

export const FONTS = {
  h1: 28,
  h2: 22,
  h3: 18,
  body: 14,
  small: 12,
};

// Background color dihapus dari sini karena sekarang dinamis
export const LAYOUT = {
  containerWrapper: {
    flex: 1,
    alignItems: 'center' as const,
  },
  containerInner: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 1200 : '100%',
    padding: isLargeScreen ? 32 : 16,
  }
};