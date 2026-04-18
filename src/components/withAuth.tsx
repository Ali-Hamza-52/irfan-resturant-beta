'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import { RootState } from '@/lib/redux/store';

// This is a simple HOC for client-side protected routes.
// A more robust solution might involve middleware.
const withAuth = <P extends object>(WrappedComponent: React.ComponentType<P>) => {
  const AuthComponent = (props: P) => {
    const router = useRouter();
    const { token, isInitialized } = useSelector((state: RootState) => state.auth);

    useEffect(() => {
      // In a real app, you would also validate the token.
      // For now, we just check for its existence.
      if (!isInitialized) {
        return;
      }
      if (!token) {
        router.replace('/login');
      }
    }, [token, router, isInitialized]);

    // Render a loading state or null while checking auth
    if (!isInitialized) {
      return null; // Or a loading spinner
    }

    if (!token) {
      return null; // Or a loading spinner
    }

    return <WrappedComponent {...props} />;
  };

  return AuthComponent;
};

export default withAuth;
