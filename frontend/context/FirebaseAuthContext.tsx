'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { onAuthChange, getCurrentUserToken } from '@/lib/firebase';
import { useRouter } from 'next/navigation';

interface FirebaseAuthContextType {
  user: User | null;
  loading: boolean;
  idToken: string | null;
  refreshToken: () => Promise<void>;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextType>({
  user: null,
  loading: true,
  idToken: null,
  refreshToken: async () => {},
});

export const useFirebaseAuth = () => useContext(FirebaseAuthContext);

export const FirebaseAuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [idToken, setIdToken] = useState<string | null>(null);
  const router = useRouter();

  const refreshToken = async () => {
    const token = await getCurrentUserToken();
    setIdToken(token);
  };

  useEffect(() => {
    const unsubscribe = onAuthChange(async (firebaseUser) => {
      setUser(firebaseUser);
      
      if (firebaseUser) {
        // Get ID token for API calls
        const token = await firebaseUser.getIdToken();
        setIdToken(token);
        
        // Store in localStorage for API client
        localStorage.setItem('firebase_token', token);
      } else {
        setIdToken(null);
        localStorage.removeItem('firebase_token');
      }
      
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Refresh token every 50 minutes (Firebase tokens expire after 1 hour)
  useEffect(() => {
    if (!user) return;

    const interval = setInterval(async () => {
      await refreshToken();
    }, 50 * 60 * 1000); // 50 minutes

    return () => clearInterval(interval);
  }, [user]);

  return (
    <FirebaseAuthContext.Provider value={{ user, loading, idToken, refreshToken }}>
      {children}
    </FirebaseAuthContext.Provider>
  );
};
