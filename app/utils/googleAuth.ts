import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';

// Google login runs through the app's existing Supabase project.
// Setup still needed outside the code (no secrets belong in this file):
// 1. In Supabase: Authentication > Providers > Google, enable it and add
//    the Google OAuth client ID and secret from Google Cloud Console.
// 2. In Supabase: Authentication > URL Configuration, add the redirect
//    URL below (app scheme from app.json) to the allowed redirect URLs.
// 3. In Google Cloud Console, add the Supabase callback URL shown on that
//    Supabase Google provider page as an authorised redirect URI.
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://fmtsklswpgdhwtdtctng.supabase.co';
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? 'sb_publishable_Ho0i_66EM7tNvuE40ywAYA_MMP65o7W';
const SESSION_KEY = 'homesplit_google_session';
export const GOOGLE_REDIRECT = 'abacusai1782357859://auth/callback';

export interface GoogleUser { email: string; name?: string }

export async function startGoogleLogin(): Promise<void> {
  const url = `${SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(GOOGLE_REDIRECT)}`;
  await Linking.openURL(url);
}

export async function handleGoogleCallback(url: string): Promise<GoogleUser | null> {
  const fragment = url.split('#')[1] ?? '';
  const params = new URLSearchParams(fragment);
  const accessToken = params.get('access_token');
  if (!accessToken) return null;
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return null;
  const user = await res.json();
  const profile: GoogleUser = {
    email: user.email ?? '',
    name: user.user_metadata?.full_name ?? user.user_metadata?.name,
  };
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify({ accessToken, profile }));
  return profile;
}

export async function getGoogleUser(): Promise<GoogleUser | null> {
  try {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw).profile ?? null) : null;
  } catch { return null; }
}

export async function signOutGoogle(): Promise<void> {
  await AsyncStorage.removeItem(SESSION_KEY);
}
