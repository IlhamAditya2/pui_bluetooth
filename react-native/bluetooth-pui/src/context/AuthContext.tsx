import React, { createContext, useContext, useState } from 'react';

interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'dosen' | 'mahasiswa';
  bluetooth_id?: string;
  nomor_induk?: string;
}

interface AuthContextType {
  user: User | null;
  role: 'admin' | 'dosen' | 'mahasiswa' | null;
  token: string | null;
  login: (userData: User, token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<'admin' | 'dosen' | 'mahasiswa' | null>(null);
  const [token, setToken] = useState<string | null>(null);

  const login = (userData: User, userToken: string) => {
    setUser(userData);
    setRole(userData.role);
    setToken(userToken);
  };

  const logout = () => {
    setUser(null); setRole(null); setToken(null);
  };

  return (
    <AuthContext.Provider value={{ user, role, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};