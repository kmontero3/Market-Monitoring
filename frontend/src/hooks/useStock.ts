import { useQuery } from '@tanstack/react-query';
import { stockApi } from '../services/api';

const STOCK_STALE = 4 * 60 * 1000;
const STOCK_REFETCH = 5 * 60 * 1000;

export function useStockSummary(ticker: string) {
  return useQuery({
    queryKey: ['stock', ticker, 'summary'],
    queryFn: () => stockApi.getSummary(ticker),
    staleTime: STOCK_STALE,
    refetchInterval: STOCK_REFETCH,
    enabled: !!ticker,
    retry: 2,
  });
}

export function useStockOHLCV(ticker: string, period: string, interval = '1d') {
  return useQuery({
    queryKey: ['stock', ticker, 'ohlcv', period, interval],
    queryFn: () => stockApi.getOHLCV(ticker, period, interval),
    staleTime: STOCK_STALE,
    enabled: !!ticker,
    retry: 2,
  });
}

export function useStockTechnicals(ticker: string) {
  return useQuery({
    queryKey: ['stock', ticker, 'technicals'],
    queryFn: () => stockApi.getTechnicals(ticker),
    staleTime: STOCK_STALE,
    refetchInterval: STOCK_REFETCH,
    enabled: !!ticker,
    retry: 2,
  });
}

export function useStockEarnings(ticker: string) {
  return useQuery({
    queryKey: ['stock', ticker, 'earnings'],
    queryFn: () => stockApi.getEarnings(ticker),
    staleTime: 4 * 60 * 60 * 1000,
    enabled: !!ticker,
    retry: 2,
  });
}

export function useStockInsiders(ticker: string) {
  return useQuery({
    queryKey: ['stock', ticker, 'insiders'],
    queryFn: () => stockApi.getInsiders(ticker),
    staleTime: 4 * 60 * 60 * 1000,
    enabled: !!ticker,
    retry: 2,
  });
}

export function useStockAnalysts(ticker: string) {
  return useQuery({
    queryKey: ['stock', ticker, 'analysts'],
    queryFn: () => stockApi.getAnalysts(ticker),
    staleTime: 4 * 60 * 60 * 1000,
    enabled: !!ticker,
    retry: 2,
  });
}

export function useStockNews(ticker: string) {
  return useQuery({
    queryKey: ['stock', ticker, 'news'],
    queryFn: () => stockApi.getNews(ticker),
    staleTime: 30 * 60 * 1000,
    refetchInterval: 30 * 60 * 1000,
    enabled: !!ticker,
    retry: 2,
  });
}

export function useStockOptions(ticker: string) {
  return useQuery({
    queryKey: ['stock', ticker, 'options'],
    queryFn: () => stockApi.getOptions(ticker),
    staleTime: STOCK_STALE,
    refetchInterval: STOCK_REFETCH,
    enabled: !!ticker,
    retry: 2,
  });
}

export function useStockFinancials(ticker: string) {
  return useQuery({
    queryKey: ['stock', ticker, 'financials'],
    queryFn: () => stockApi.getFinancials(ticker),
    staleTime: 11 * 60 * 60 * 1000, // 11 hours — just under 12hr EDGAR cache
    enabled: !!ticker,
    retry: 1, // EDGAR can be slow; only retry once
  });
}
