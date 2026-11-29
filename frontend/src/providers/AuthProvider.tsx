import type { AuthContextType } from '@/contexts/AuthContext';
import AuthContext from '@/contexts/AuthContext';
import { CurrentUser, type CurrentUserResponse } from '@/types';
import { api } from '@/lib/api';
import { disconnectPushOnLogout, preference, savePreference } from '@/lib/desktop-push';
import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

const unauthenticatedAuthValue: AuthContextType = {
  isAuthenticated: false,
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [authValue, setAuthValue] = useState<AuthContextType | null>(null);
  const navigate = useNavigate();

  const fetchCurrentUser = useCallback(
    async function refreshUser() {
      try {
        const response = await api.get<CurrentUserResponse>('/api/users/me', {
          validateStatus: (status) => status >= 200 && status < 500,
        });

        if (response.status >= 400) {
          setAuthValue(unauthenticatedAuthValue);
          return;
        }

        const data = response.data;

        if (data.authenticated === true) {
          const user = new CurrentUser(
            data.id,
            data.email,
            data.username,
            data.displayName,
            data.avatarUrl,
            data.roles,
            data.permissions,
          );

          setAuthValue({
            isAuthenticated: true,
            user,
            refreshUser,
            logout: async () => {
              const push = preference(user.id);
              await disconnectPushOnLogout(user.id).catch(() => {});
              await api.post('/api/logout');
              if (push.off || push.retryAfter) {
                savePreference(user.id, { off: push.off, retryAfter: push.retryAfter });
              }
              setAuthValue(unauthenticatedAuthValue);
              navigate('/');
            },
          });
        } else {
          setAuthValue(unauthenticatedAuthValue);
        }
      } catch (error) {
        console.error('Failed to fetch user data', error);
        setAuthValue(unauthenticatedAuthValue);
      }
    },
    [navigate],
  );

  useEffect(() => {
    const t = setTimeout(() => {
      fetchCurrentUser();
    }, 0);
    function refreshOnFocus() {
      if (document.visibilityState === 'visible') void fetchCurrentUser();
    }
    window.addEventListener('focus', refreshOnFocus);
    return () => {
      clearTimeout(t);
      window.removeEventListener('focus', refreshOnFocus);
    };
  }, [fetchCurrentUser]);

  return <AuthContext.Provider value={authValue}>{children}</AuthContext.Provider>;
};
