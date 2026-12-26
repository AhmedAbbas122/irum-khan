import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchPublicBootstrap } from '../lib/salon-db';
import type { PublicBootstrapData } from '../types';

interface SalonContextValue {
  data: PublicBootstrapData | null;
  loading: boolean;
  error: string | null;
  refreshPublicData: () => Promise<void>;
  currentPath: string;
  navigate: (to: string, opts?: { preselectedServiceSlug?: string }) => void;
  preselectedServiceSlug: string | null;
  setPreselectedServiceSlug: (slug: string | null) => void;
}

const SalonContext = createContext<SalonContextValue | null>(null);

export function SalonProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<PublicBootstrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPath, setCurrentPath] = useState<string>(
    () => window.location.pathname || '/',
  );
  const [preselectedServiceSlug, setPreselectedServiceSlug] = useState<
    string | null
  >(null);

  const refreshPublicData = useCallback(async () => {
    try {
      setError(null);
      const res = await fetchPublicBootstrap();
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load salon details.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPublicData();
  }, [refreshPublicData]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback(
    (to: string, opts?: { preselectedServiceSlug?: string }) => {
      if (opts?.preselectedServiceSlug) {
        setPreselectedServiceSlug(opts.preselectedServiceSlug);
      } else if (to !== '/book') {
        setPreselectedServiceSlug(null);
      }

      const [pathname, search] = to.split('?');
      const url = search ? `${pathname}?${search}` : pathname;
      if (window.location.pathname + window.location.search !== url) {
        window.history.pushState({}, '', url);
      }
      setCurrentPath(pathname || '/');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [],
  );

  return (
    <SalonContext.Provider
      value={{
        data,
        loading,
        error,
        refreshPublicData,
        currentPath,
        navigate,
        preselectedServiceSlug,
        setPreselectedServiceSlug,
      }}
    >
      {children}
    </SalonContext.Provider>
  );
}

export function useSalon() {
  const ctx = useContext(SalonContext);
  if (!ctx) {
    throw new Error('useSalon must be used inside SalonProvider');
  }
  return ctx;
}
