import { create } from 'zustand';
import { useAppStore } from './useAppStore';
import { requireSupabase } from '../lib/supabase';
import type { GraphicsQuality } from './useAppStore';

export interface UserJourneyRecord {
  world_id: string;
  first_visited_at: string | null;
  last_visited_at: string | null;
  is_saved: boolean;
}

export interface SavedDiscoveryRecord {
  discovery_id: string;
  discovered_at: string;
}

interface UserSettingsRow {
  graphics_quality: GraphicsQuality;
  sound_enabled: boolean;
  ambient_volume: number;
  mouse_sensitivity: number;
  movement_speed: number;
  invert_y: boolean;
  reduce_motion: boolean;
}

const DEFAULT_ACCOUNT_SETTINGS = {
  graphicsQuality: 'high' as GraphicsQuality,
  audioEnabled: true,
  ambientVolume: 0.7,
  mouseSensitivity: 1.0,
  movementSpeed: 1.0,
  invertY: false,
  reduceMotion: false,
};

interface UserDataState {
  userId: string | null;
  journeys: UserJourneyRecord[];
  savedDiscoveries: SavedDiscoveryRecord[];
  loading: boolean;
  saving: boolean;
  error: string | null;
  loadAccount: (userId: string) => Promise<void>;
  clearAccount: () => void;
  recordWorldVisit: (userId: string, worldId: string) => Promise<void>;
  toggleJourney: (userId: string, worldId: string, saved: boolean) => Promise<void>;
  toggleDiscovery: (userId: string, discoveryId: string, saved: boolean) => Promise<void>;
  saveUserSettings: (userId: string) => Promise<void>;
}

const errorMessage = (error: unknown, fallback: string) => {
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string') return message;
  }
  return fallback;
};

const setFailure = (set: (state: Partial<UserDataState>) => void, error: unknown, fallback: string) => {
  set({ error: errorMessage(error, fallback), saving: false, loading: false });
};

let accountLoadVersion = 0;

export const useUserDataStore = create<UserDataState>((set, get) => ({
  userId: null,
  journeys: [],
  savedDiscoveries: [],
  loading: false,
  saving: false,
  error: null,

  loadAccount: async (userId) => {
    if (get().userId === userId && (get().loading || !get().error)) return;
    const requestVersion = ++accountLoadVersion;
    const sameAccount = get().userId === userId;
    if (!sameAccount) {
      useAppStore.setState(DEFAULT_ACCOUNT_SETTINGS);
    }
    set({
      userId,
      journeys: sameAccount ? get().journeys : [],
      savedDiscoveries: sameAccount ? get().savedDiscoveries : [],
      loading: true,
      error: null,
    });
    try {
      const client = requireSupabase();
      const [journeyResult, discoveryResult, settingsResult] = await Promise.all([
        client
          .from('user_journeys')
          .select('world_id, first_visited_at, last_visited_at, is_saved')
          .eq('user_id', userId)
          .order('last_visited_at', { ascending: false, nullsFirst: false }),
        client
          .from('saved_discoveries')
          .select('discovery_id, discovered_at')
          .eq('user_id', userId)
          .order('discovered_at', { ascending: false }),
        client.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
      ]);

      const failed = journeyResult.error ?? discoveryResult.error ?? settingsResult.error;
      if (failed) throw failed;
      if (requestVersion !== accountLoadVersion) return;

      set({
        journeys: journeyResult.data ?? [],
        savedDiscoveries: discoveryResult.data ?? [],
        loading: false,
        error: null,
      });

      if (settingsResult.data) {
        const settings = settingsResult.data as UserSettingsRow;
        useAppStore.setState({
          graphicsQuality: settings.graphics_quality,
          audioEnabled: settings.sound_enabled,
          ambientVolume: settings.ambient_volume,
          mouseSensitivity: settings.mouse_sensitivity,
          movementSpeed: settings.movement_speed,
          invertY: settings.invert_y,
          reduceMotion: settings.reduce_motion,
        });
      }
    } catch (error) {
      if (requestVersion === accountLoadVersion) {
        setFailure(set, error, 'Could not load your account data. Check your connection and try again.');
      }
    }
  },

  clearAccount: () => {
    accountLoadVersion += 1;
    set({
      userId: null,
      journeys: [],
      savedDiscoveries: [],
      loading: false,
      saving: false,
      error: null,
    });
  },

  recordWorldVisit: async (userId, worldId) => {
    set({ saving: true, error: null });
    try {
      const { error } = await requireSupabase().rpc('record_world_visit', {
        p_world_id: worldId,
      });
      if (error) throw error;
      if (get().userId !== userId) return;

      const current = get().journeys.find((journey) => journey.world_id === worldId);
      const now = new Date().toISOString();
      const updated: UserJourneyRecord = {
        world_id: worldId,
        first_visited_at: current?.first_visited_at ?? now,
        last_visited_at: now,
        is_saved: current?.is_saved ?? false,
      };
      set((state) => ({
        userId,
        journeys: [
          updated,
          ...state.journeys.filter((journey) => journey.world_id !== worldId),
        ],
        saving: false,
        error: null,
      }));
    } catch (error) {
      if (get().userId === userId) {
        setFailure(set, error, 'Your visit could not be saved to your account.');
      }
      throw new Error(errorMessage(error, 'Your visit could not be saved to your account.'), {
        cause: error,
      });
    }
  },

  toggleJourney: async (userId, worldId, saved) => {
    set({ saving: true, error: null });
    try {
      const client = requireSupabase();
      if (saved) {
        const { error } = await client
          .from('user_journeys')
          .upsert({ user_id: userId, world_id: worldId, is_saved: true }, { onConflict: 'user_id,world_id' });
        if (error) throw error;
        if (get().userId !== userId) return;
        const current = get().journeys.find((journey) => journey.world_id === worldId);
        set((state) => ({
          journeys: [
            {
              world_id: worldId,
              first_visited_at: current?.first_visited_at ?? null,
              last_visited_at: current?.last_visited_at ?? null,
              is_saved: true,
            },
            ...state.journeys.filter((journey) => journey.world_id !== worldId),
          ],
          saving: false,
          error: null,
        }));
      } else {
        const { error } = await client.rpc('unsave_journey', { p_world_id: worldId });
        if (error) throw error;
        if (get().userId !== userId) return;
        const current = get().journeys.find((journey) => journey.world_id === worldId);
        set((state) => ({
          journeys: current?.first_visited_at || current?.last_visited_at
            ? state.journeys.map((journey) =>
                journey.world_id === worldId ? { ...journey, is_saved: false } : journey
              )
            : state.journeys.filter((journey) => journey.world_id !== worldId),
          saving: false,
          error: null,
        }));
      }
    } catch (error) {
      if (get().userId === userId) {
        setFailure(set, error, 'This journey could not be saved. Check your connection and try again.');
      }
      throw new Error(errorMessage(error, 'This journey could not be saved.'), { cause: error });
    }
  },

  toggleDiscovery: async (userId, discoveryId, saved) => {
    set({ saving: true, error: null });
    try {
      const client = requireSupabase();
      if (saved) {
        const { error } = await client
          .from('saved_discoveries')
          .upsert(
            { user_id: userId, discovery_id: discoveryId },
            { onConflict: 'user_id,discovery_id', ignoreDuplicates: true }
          );
        if (error) throw error;
        if (get().userId !== userId) return;
        const current = get().savedDiscoveries.find((entry) => entry.discovery_id === discoveryId);
        set((state) => ({
          savedDiscoveries: current
            ? state.savedDiscoveries
            : [{ discovery_id: discoveryId, discovered_at: new Date().toISOString() }, ...state.savedDiscoveries],
          saving: false,
          error: null,
        }));
      } else {
        const { error } = await client
          .from('saved_discoveries')
          .delete()
          .eq('user_id', userId)
          .eq('discovery_id', discoveryId);
        if (error) throw error;
        if (get().userId !== userId) return;
        set((state) => ({
          savedDiscoveries: state.savedDiscoveries.filter(
            (entry) => entry.discovery_id !== discoveryId
          ),
          saving: false,
          error: null,
        }));
      }
    } catch (error) {
      if (get().userId === userId) {
        setFailure(set, error, 'This discovery could not be saved. Check your connection and try again.');
      }
      throw new Error(errorMessage(error, 'This discovery could not be saved.'), { cause: error });
    }
  },

  saveUserSettings: async (userId) => {
    set({ saving: true, error: null });
    const state = useAppStore.getState();
    const buildPayload = (quality: GraphicsQuality) => ({
      user_id: userId,
      graphics_quality: quality,
      sound_enabled: state.audioEnabled,
      ambient_volume: state.ambientVolume,
      mouse_sensitivity: state.mouseSensitivity,
      movement_speed: state.movementSpeed,
      invert_y: state.invertY,
      reduce_motion: state.reduceMotion,
      updated_at: new Date().toISOString(),
    });
    try {
      const client = requireSupabase();
      let { error } = await client
        .from('user_settings')
        .upsert(buildPayload(state.graphicsQuality), { onConflict: 'user_id' });
      // Fall back to 'high' if an unmigrated database rejects 'ultra' via check constraint
      if (error && state.graphicsQuality === 'ultra') {
        const fallback = await client
          .from('user_settings')
          .upsert(buildPayload('high'), { onConflict: 'user_id' });
        error = fallback.error;
      }
      if (error) throw error;
      if (get().userId !== userId) return;
      set({ saving: false, error: null });
    } catch (error) {
      if (get().userId === userId) setFailure(set, error, 'Your settings could not be saved.');
      throw new Error(errorMessage(error, 'Your settings could not be saved.'), { cause: error });
    }
  },
}));
