import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useToast } from '../useToast';

describe('useToast Hook', () => {
  it('should add success toast', () => {
    const { result } = renderHook(() => useToast());

    act(() => {
      result.current.success('Success', 'Operation completed');
    });

    expect(result.current.toasts).toHaveLength(1);
    expect(result.current.toasts[0].type).toBe('success');
    expect(result.current.toasts[0].title).toBe('Success');
    expect(result.current.toasts[0].message).toBe('Operation completed');
  });

  it('should add error toast', () => {
    const { result } = renderHook(() => useToast());

    act(() => {
      result.current.error('Error', 'Something went wrong');
    });

    expect(result.current.toasts).toHaveLength(1);
    expect(result.current.toasts[0].type).toBe('error');
  });

  it('should add multiple toasts', () => {
    const { result } = renderHook(() => useToast());

    act(() => {
      result.current.success('Success 1');
      result.current.info('Info 1');
      result.current.warning('Warning 1');
    });

    expect(result.current.toasts).toHaveLength(3);
  });

  it('should close toast by id', () => {
    const { result } = renderHook(() => useToast());

    let toastId: string;
    act(() => {
      toastId = result.current.success('Success');
    });

    expect(result.current.toasts).toHaveLength(1);

    act(() => {
      result.current.closeToast(toastId);
    });

    expect(result.current.toasts).toHaveLength(0);
  });

  it('should generate unique ids for toasts', () => {
    const { result } = renderHook(() => useToast());

    let id1: string | undefined;
    let id2: string | undefined;
    act(() => {
      id1 = result.current.success('Toast 1');
      id2 = result.current.success('Toast 2');
    });

    expect(id1).toBeDefined();
    expect(id2).toBeDefined();
    expect(id1).not.toBe(id2);
  });
});
