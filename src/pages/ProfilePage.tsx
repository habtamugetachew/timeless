import React, { useEffect, useState, type FormEvent } from 'react';
import { CalendarDays, Compass, MailCheck, MapPinned, Sparkles, UserRound } from 'lucide-react';
import { PageTransition } from '../components/ui/PageTransition';
import { PrimaryButton } from '../components/ui/Buttons';
import { useAuth } from '../auth/useAuth';
import { requireSupabase } from '../lib/supabase';
import { useUserDataStore } from '../store/useUserDataStore';

interface ProfileRecord {
  display_name: string;
  profile_image_url: string | null;
  created_at: string;
}

export const ProfilePage: React.FC = () => {
  const { user } = useAuth();
  const journeys = useUserDataStore((state) => state.journeys);
  const savedDiscoveries = useUserDataStore((state) => state.savedDiscoveries);
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    void (async () => {
      try {
        const { data, error: queryError } = await requireSupabase()
          .from('profiles')
          .select('display_name, profile_image_url, created_at')
          .eq('id', user.id)
          .maybeSingle();
        if (!active) return;
        if (queryError) {
          setError(queryError.message);
        } else if (!data) {
          setError('Your profile record is missing. Please sign out and contact support if it persists.');
        } else {
          const record = data as ProfileRecord;
          setProfile(record);
          setDisplayName(record.display_name);
          setImageUrl(record.profile_image_url ?? '');
          setError(null);
        }
      } catch (reason) {
        if (active) {
          setError(reason instanceof Error ? reason.message : 'Your profile could not be loaded.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [user]);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    const name = displayName.trim();
    if (name.length < 2 || name.length > 80) {
      setError('Display name must be between 2 and 80 characters.');
      return;
    }

    const trimmedUrl = imageUrl.trim();
    if (trimmedUrl) {
      try {
        const parsed = new URL(trimmedUrl);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
          setError('Profile image URL must use HTTPS or HTTP.');
          return;
        }
      } catch {
        setError('Enter a valid profile image URL or leave the field blank.');
        return;
      }
    }

    if (!user) return;
    setSaving(true);
    try {
      const { data, error: updateError } = await requireSupabase()
        .from('profiles')
        .update({ display_name: name, profile_image_url: trimmedUrl || null })
        .eq('id', user.id)
        .select('display_name, profile_image_url, created_at')
        .single();
      if (updateError) throw updateError;
      const updated = data as ProfileRecord;
      setProfile(updated);
      setDisplayName(updated.display_name);
      setImageUrl(updated.profile_image_url ?? '');
      setSuccess('Your profile has been saved.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Your profile could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const visitedCount = journeys.filter((journey) => journey.last_visited_at).length;
  const savedJourneyCount = journeys.filter((journey) => journey.is_saved).length;
  const joinedAt = profile?.created_at ?? user?.created_at;

  return (
    <PageTransition>
      <div className="mx-auto max-w-5xl px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
        <header className="mb-10">
          <p className="text-[10px] uppercase tracking-[0.3em] text-[#D8B46A]">Personal archive</p>
          <h1 className="mt-2 font-display text-3xl text-[#E8DDC6] sm:text-5xl">Explorer Profile</h1>
          <p className="mt-4 max-w-2xl font-editorial text-lg leading-relaxed text-[#E8DDC6]/65">
            Manage the profile and account statistics attached to your verified TIMELESS account.
          </p>
        </header>

        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <section className="border border-[#D8B46A]/25 bg-[#29231B]/25 p-6 sm:p-8">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border border-[#D8B46A]/45 bg-[#100E0A]">
                {profile?.profile_image_url ? (
                  <img
                    src={profile.profile_image_url}
                    alt={`${profile.display_name} profile`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserRound className="h-7 w-7 text-[#D8B46A]" />
                )}
              </div>
              <div className="min-w-0">
                <h2 className="truncate font-display text-xl text-[#E8DDC6]">
                  {profile?.display_name || user?.user_metadata.display_name || 'Explorer'}
                </h2>
                <p className="truncate text-xs text-[#E8DDC6]/55">{user?.email}</p>
              </div>
            </div>

            <div className="mt-7 space-y-4 border-t border-[#D8B46A]/15 pt-5">
              <p className="flex items-center gap-2 text-xs text-[#E8DDC6]/70">
                <MailCheck className="h-4 w-4 text-[#D8B46A]" />
                {user?.email_confirmed_at ? 'Email verified' : 'Email verification pending'}
              </p>
              <p className="flex items-center gap-2 text-xs text-[#E8DDC6]/70">
                <CalendarDays className="h-4 w-4 text-[#D8B46A]" />
                Joined {joinedAt ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(joinedAt)) : 'Date unavailable'}
              </p>
            </div>

            <div className="mt-7 grid grid-cols-3 gap-2">
              {[
                { label: 'Visited', value: visitedCount, icon: MapPinned },
                { label: 'Saved', value: savedJourneyCount, icon: Compass },
                { label: 'Discoveries', value: savedDiscoveries.length, icon: Sparkles },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} className="border border-[#D8B46A]/15 p-3 text-center">
                  <Icon className="mx-auto h-4 w-4 text-[#D8B46A]" />
                  <p className="mt-2 font-display text-xl text-[#E8DDC6]">{value}</p>
                  <p className="text-[8px] uppercase tracking-[0.13em] text-[#E8DDC6]/50">{label}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="border border-[#D8B46A]/25 bg-[#15120D] p-6 sm:p-8">
            <h2 className="font-display text-xl text-[#E8DDC6]">Profile details</h2>
            {error && (
              <p role="alert" className="mt-4 border border-red-300/30 bg-red-950/20 p-3 text-sm text-red-100/85">
                {error}
              </p>
            )}
            {success && (
              <p role="status" className="mt-4 border border-emerald-300/25 bg-emerald-950/20 p-3 text-sm text-emerald-100/85">
                {success}
              </p>
            )}
            {loading ? (
              <p className="mt-5 text-sm text-[#E8DDC6]/60">Loading profile…</p>
            ) : (
              <form className="mt-6 space-y-5" onSubmit={handleSave}>
                <label className="block text-xs uppercase tracking-[0.15em] text-[#E8DDC6]/70">
                  Display name
                  <input
                    className="mt-2 w-full border border-[#D8B46A]/25 bg-[#100E0A] px-4 py-3 text-sm text-[#E8DDC6] outline-none focus:border-[#D8B46A]"
                    minLength={2}
                    maxLength={80}
                    required
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                  />
                </label>
                <label className="block text-xs uppercase tracking-[0.15em] text-[#E8DDC6]/70">
                  Profile image URL
                  <input
                    className="mt-2 w-full border border-[#D8B46A]/25 bg-[#100E0A] px-4 py-3 text-sm text-[#E8DDC6] outline-none focus:border-[#D8B46A]"
                    type="url"
                    maxLength={2048}
                    placeholder="https://…"
                    value={imageUrl}
                    onChange={(event) => setImageUrl(event.target.value)}
                  />
                </label>
                <p className="text-xs text-[#E8DDC6]/45">
                  Email address: {user?.email}. Change it through your account provider after verification.
                </p>
                <PrimaryButton type="submit" disabled={saving || !profile}>
                  {saving ? 'Saving profile…' : 'Save profile'}
                </PrimaryButton>
              </form>
            )}
          </section>
        </div>
      </div>
    </PageTransition>
  );
};
