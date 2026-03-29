import { useQuery } from '@tanstack/react-query';
import { marketApi, economicApi } from '../services/api';
import type { TickerBarData } from '../types';

export function useMarketOverview() {
  return useQuery({
    queryKey: ['market', 'overview'],
    queryFn: marketApi.getOverview,
    staleTime: 4 * 60 * 1000,   // 4 min — re-fetch after 5-min backend TTL
    refetchInterval: 5 * 60 * 1000,
    retry: 2,
  });
}

export function useSectors(timeframe: string) {
  return useQuery({
    queryKey: ['market', 'sectors', timeframe],
    queryFn: () => marketApi.getSectors(timeframe),
    staleTime: 4 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
    retry: 2,
  });
}

export function useYields(period: string) {
  return useQuery({
    queryKey: ['economic', 'yields', period],
    queryFn: () => economicApi.getYields(period),
    staleTime: 55 * 60 * 1000,
    refetchInterval: 60 * 60 * 1000,
    retry: 2,
  });
}

export function useYieldSpread(period: string) {
  return useQuery({
    queryKey: ['economic', 'yield-spread', period],
    queryFn: () => economicApi.getYieldSpread(period),
    staleTime: 55 * 60 * 1000,
    refetchInterval: 60 * 60 * 1000,
    retry: 2,
  });
}

export function usePCE() {
  return useQuery({
    queryKey: ['economic', 'pce'],
    queryFn: economicApi.getPCE,
    staleTime: 5 * 60 * 60 * 1000,
    retry: 2,
  });
}

export function useTickerBar() {
  return useQuery<TickerBarData>({
    queryKey: ['market', 'ticker-bar'],
    queryFn: marketApi.getTickerBar,
    staleTime: 4 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
    retry: 2,
  });
}
