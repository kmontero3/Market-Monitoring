import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, beforeAll, afterEach, afterAll } from 'vitest';
import React from 'react';
import { server } from '../mocks/server';
import { useStockSummary, useStockNews } from '../../hooks/useStock';

beforeAll(() => server.listen({ onUnhandledRequest: 'warn' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function makeWrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: qc }, children);
}

describe('useStockSummary', () => {
  it('returns stock data for a valid ticker', async () => {
    const { result } = renderHook(() => useStockSummary('AAPL'), {
      wrapper: makeWrapper(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.ticker).toBe('AAPL');
    expect(result.current.data?.price).toBe(185.0);
  });

  it('does not fetch when ticker is empty', () => {
    const { result } = renderHook(() => useStockSummary(''), {
      wrapper: makeWrapper(),
    });
    expect(result.current.fetchStatus).toBe('idle');
  });
});

describe('useStockNews', () => {
  it('returns news items', async () => {
    const { result } = renderHook(() => useStockNews('AAPL'), {
      wrapper: makeWrapper(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(Array.isArray(result.current.data)).toBe(true);
    expect(result.current.data![0].headline).toBe('Apple Reports Record Earnings');
  });
});
