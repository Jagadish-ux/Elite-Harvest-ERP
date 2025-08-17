import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  User as FirebaseUser,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  connectAuthEmulator
} from 'firebase/auth';
import { doc, getDoc, setDoc, enableNetwork, disableNetwork } from 'firebase/firestore';
import { auth, db, DEMO_MODE } from '../config/firebase';
import { User } from '../types';
import toast from 'react-hot-toast';
import { AuditService } from '../services/auditService';

interface AuthContextType {
  currentUser: User | null;
  firebaseUser: FirebaseUser | null;
  loading: boolean;
  isOffline: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string, role: 'admin' | 'employee') => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  isDemoMode: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  
  const auditService = AuditService.getInstance();

  // Handle network status
  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      if (DEMO_MODE) {
        enableNetwork(db).catch(console.error);
      }
    };

    const handleOffline = () => {
      setIsOffline(true);
      if (DEMO_MODE) {
        disableNetwork(db).catch(console.error);
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      console.log('🔐 Auth state changed:', user ? 'User logged in' : 'User logged out');
      setFirebaseUser(user);
      
      if (user) {
        try {
          console.log('👤 Fetching user document for:', user.uid);
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            console.log('✅ User document found:', userData);
            setCurrentUser({
              id: user.uid,
              email: user.email!,
              name: userData.name,
              role: userData.role,
              phone: userData.phone,
              createdAt: userData.createdAt?.toDate() || new Date(),
              updatedAt: userData.updatedAt?.toDate() || new Date(),
            });
          } else {
            console.log('📝 User document not found, creating new one');
            if (DEMO_MODE) {
              const newUserData = {
                name: user.displayName || user.email?.split('@')[0] || 'Demo User',
                role: 'admin',
                email: user.email,
                createdAt: new Date(),
                updatedAt: new Date(),
              };
              
              try {
                await setDoc(doc(db, 'users', user.uid), newUserData);
                console.log('✅ User document created successfully');
                setCurrentUser({
                  id: user.uid,
                  email: user.email!,
                  name: newUserData.name,
                  role: newUserData.role,
                  phone: undefined,
                  createdAt: newUserData.createdAt,
                  updatedAt: newUserData.updatedAt,
                });
              } catch (createError) {
                console.warn('⚠️ Could not create user document, using default:', createError);
                setCurrentUser({
                  id: user.uid,
                  email: user.email!,
                  name: user.email?.split('@')[0] || 'Demo Admin',
                  role: 'admin',
                  createdAt: new Date(),
                  updatedAt: new Date(),
                });
              }
            } else {
              console.error('❌ User document not found in production mode');
              setCurrentUser(null);
            }
          }
        } catch (error) {
          console.warn('⚠️ Error fetching user data:', error);
          if (DEMO_MODE) {
            console.log('🔧 Creating fallback demo user');
            setCurrentUser({
              id: user.uid,
              email: user.email!,
              name: user.email?.split('@')[0] || 'Demo Admin',
              role: 'admin',
              createdAt: new Date(),
              updatedAt: new Date(),
            });
            console.log('✅ Fallback demo user created');
          } else {
            console.error('❌ Failed to fetch user data in production mode');
            setCurrentUser(null);
          }
        }
      } else {
        console.log('👋 User logged out');
        setCurrentUser(null);
      }
      
      console.log('🏁 Auth loading complete');
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const login = async (email: string, password: string) => {
    try {
      setLoading(true);
      console.log('🔑 Attempting login for:', email);
      await signInWithEmailAndPassword(auth, email, password);
      console.log('✅ Firebase authentication successful');
      // Success handling will happen in onAuthStateChanged
    } catch (error: any) {
      console.error('❌ Login failed:', error);
      setLoading(false);
      toast.error(error.message || 'Failed to log in');
      throw error;
    }
  };

  const register = async (email: string, password: string, name: string, role: 'admin' | 'employee') => {
    try {
      setLoading(true);
      console.log('📝 Attempting registration for:', email);
      const { user } = await createUserWithEmailAndPassword(auth, email, password);
      console.log('✅ Firebase user created:', user.uid);
      
      const userData = {
        name,
        role,
        email,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      try {
        await setDoc(doc(db, 'users', user.uid), userData);
        console.log('✅ User document created in Firestore');
      } catch (dbError) {
        console.warn('⚠️ Could not save user data to database:', dbError);
        // Continue anyway in demo mode
      }
      
      toast.success('Account created successfully!');
    } catch (error: any) {
      console.error('❌ Registration failed:', error);
      setLoading(false);
      toast.error(error.message || 'Failed to create account');
      throw error;
    }
  };

  const logout = async () => {
    try {
      // Log logout action before signing out
      if (currentUser && !isOffline) {
        await auditService.logAction(
          currentUser.id,
          currentUser.email,
          currentUser.name,
          'logout',
          'auth'
        ).catch(() => {
          // Silently fail audit logging when offline
        });
      }
      
      await signOut(auth);
      toast.success('Successfully logged out!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to log out');
      throw error;
    }
  };

  const resetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email);
      toast.success('Password reset email sent!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to send reset email');
      throw error;
    }
  };

  const value = {
    currentUser,
    firebaseUser,
    loading,
    isOffline,
    login,
    register,
    logout,
    resetPassword,
    isDemoMode: DEMO_MODE,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};