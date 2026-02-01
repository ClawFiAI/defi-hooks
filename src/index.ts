/**
 * DeFi Hooks - React hooks for DeFi data
 */

import { useState, useEffect, useCallback, useRef } from 'react';

// Types
export interface TokenPrice {
  address: string;
  chain: string;
  price: number;
  priceChange24h: number;
  volume24h: number;
  liquidity: number;
  marketCap?: number;
  symbol?: string;
  name?: string;
}

export interface TokenBalance {
  address: string;
  symbol: string;
  balance: string;
  balanceUsd?: number;
}

export interface WalletState {
  address: string | null;
  chainId: number | null;
  isConnected: boolean;
}

// API helper
const DEXSCREENER_API = 'https://api.dexscreener.com';

async function fetchTokenPrice(address: string): Promise<TokenPrice | null> {
  try {
    const res = await fetch(`${DEXSCREENER_API}/latest/dex/tokens/${address}`);
    const data = await res.json();
    const pair = data.pairs?.[0];
    if (!pair) return null;
    
    return {
      address,
      chain: pair.chainId,
      price: parseFloat(pair.priceUsd || '0'),
      priceChange24h: pair.priceChange?.h24 || 0,
      volume24h: pair.volume?.h24 || 0,
      liquidity: pair.liquidity?.usd || 0,
      marketCap: pair.marketCap,
      symbol: pair.baseToken?.symbol,
      name: pair.baseToken?.name,
    };
  } catch {
    return null;
  }
}

/**
 * Hook to fetch token price
 */
export function useTokenPrice(address: string | undefined, refreshInterval?: number) {
  const [data, setData] = useState<TokenPrice | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    if (!address) return;
    setLoading(true);
    setError(null);
    try {
      const result = await fetchTokenPrice(address);
      setData(result);
    } catch (e) {
      setError(e as Error);
    } finally {
      setLoading(false);
    }
  }, [address]);

  useEffect(() => {
    refresh();
    
    if (refreshInterval) {
      const interval = setInterval(refresh, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [refresh, refreshInterval]);

  return { data, loading, error, refresh };
}

/**
 * Hook to fetch multiple token prices
 */
export function useTokenPrices(addresses: string[], refreshInterval?: number) {
  const [data, setData] = useState<Map<string, TokenPrice>>(new Map());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    if (addresses.length === 0) return;
    setLoading(true);
    setError(null);
    
    try {
      const results = await Promise.all(
        addresses.map(addr => fetchTokenPrice(addr))
      );
      
      const newData = new Map<string, TokenPrice>();
      results.forEach((result, i) => {
        if (result) {
          newData.set(addresses[i], result);
        }
      });
      setData(newData);
    } catch (e) {
      setError(e as Error);
    } finally {
      setLoading(false);
    }
  }, [addresses.join(',')]);

  useEffect(() => {
    refresh();
    
    if (refreshInterval) {
      const interval = setInterval(refresh, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [refresh, refreshInterval]);

  return { data, loading, error, refresh };
}

/**
 * Hook for debounced value
 */
export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

/**
 * Hook for polling data
 */
export function usePolling<T>(
  fetcher: () => Promise<T>,
  interval: number,
  enabled: boolean = true
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const fetcherRef = useRef(fetcher);
  
  fetcherRef.current = fetcher;

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetcherRef.current();
      setData(result);
      setError(null);
    } catch (e) {
      setError(e as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    
    fetch();
    const id = setInterval(fetch, interval);
    return () => clearInterval(id);
  }, [fetch, interval, enabled]);

  return { data, loading, error, refresh: fetch };
}

/**
 * Hook for token search
 */
export function useTokenSearch(query: string, debounceMs: number = 300) {
  const debouncedQuery = useDebounce(query, debounceMs);
  const [results, setResults] = useState<TokenPrice[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.length < 2) {
      setResults([]);
      return;
    }

    setLoading(true);
    fetch(`${DEXSCREENER_API}/latest/dex/search?q=${encodeURIComponent(debouncedQuery)}`)
      .then(res => res.json())
      .then(data => {
        const pairs = data.pairs || [];
        setResults(pairs.slice(0, 10).map((pair: any) => ({
          address: pair.baseToken?.address,
          chain: pair.chainId,
          price: parseFloat(pair.priceUsd || '0'),
          priceChange24h: pair.priceChange?.h24 || 0,
          volume24h: pair.volume?.h24 || 0,
          liquidity: pair.liquidity?.usd || 0,
          symbol: pair.baseToken?.symbol,
          name: pair.baseToken?.name,
        })));
      })
      .catch(() => setResults([]))
      .finally(() => setLoading(false));
  }, [debouncedQuery]);

  return { results, loading };
}

/**
 * Hook for local storage state
 */
export function useLocalStorage<T>(key: string, initialValue: T) {
  const [storedValue, setStoredValue] = useState<T>(() => {
    if (typeof window === 'undefined') return initialValue;
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch {
      return initialValue;
    }
  });

  const setValue = useCallback((value: T | ((val: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
      }
    } catch (error) {
      console.error('useLocalStorage error:', error);
    }
  }, [key, storedValue]);

  return [storedValue, setValue] as const;
}

/**
 * Format helpers
 */
export function formatPrice(price: number): string {
  if (price >= 1) return `$${price.toFixed(2)}`;
  if (price >= 0.01) return `$${price.toFixed(4)}`;
  return `$${price.toFixed(8)}`;
}

export function formatChange(change: number): string {
  const sign = change >= 0 ? '+' : '';
  return `${sign}${change.toFixed(2)}%`;
}

export function formatCompact(value: number): string {
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(2)}K`;
  return `$${value.toFixed(2)}`;
}
