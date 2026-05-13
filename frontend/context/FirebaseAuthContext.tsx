'use client';

/**
 * FirebaseAuthContext — stub implementation
 * Firebase is not used in this project. This context is kept as a placeholder
 * for future Firebase integration if needed. The app uses JWT-based auth instead.
 */

import React, { createContext, useContext } from 'react';

interface FirebaseAuthContextType {
  user: null;
  loading: boolean;
  idToken: string | null;
  refreshToken: () => Promise<void>;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextType>({
  user: null,
  loading: false,
  idToken: null,
  refreshToken: async () => {},
});

export const useFirebaseAuth = () => useContext(FirebaseAuthContext);

export const FirebaseAuthProvider = ({ children }: { children: React.ReactNode }) => {
  return (
    <FirebaseAuthContext.Provider value={{ user: null, loading: false, idToken: null, refreshToken: async () => {} }}>
      {children}
    </FirebaseAuthContext.Provider>
  );
};
