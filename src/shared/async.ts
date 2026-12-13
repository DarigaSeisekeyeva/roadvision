import { createAsyncThunk } from '@reduxjs/toolkit';
import type { RoadVisionApi } from './api';

export const createApiThunk = createAsyncThunk.withTypes<{ extra: RoadVisionApi }>();

export type Status = 'idle' | 'loading' | 'ready' | 'error';
export interface Operation { status: Status; error?: string }
export interface Resource<T> extends Operation { data: T }
export const idle = (): Operation => ({ status: 'idle' });
export const loading = (): Operation => ({ status: 'loading' });
export const ready = (): Operation => ({ status: 'ready' });
export const failed = (error?: string): Operation => ({ status: 'error', error: error ?? 'Something went wrong. Please try again.' });
export const resource = <T>(data: T): Resource<T> => ({ status: 'idle', data });
