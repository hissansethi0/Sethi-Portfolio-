import { ProfileData, Experience, Education, PortfolioSettings } from '../types';
import {
  FIRESTORE_PATHS,
  getFirestoreDoc,
  setFirestoreDoc,
  listFirestoreCollection,
  deleteFirestoreDoc,
  isAuthenticatedAdmin,
} from '../firebase/database';
import { INITIAL_PROFILE, INITIAL_EXPERIENCE, INITIAL_EDUCATION, INITIAL_SETTINGS } from '../data/initialData';
import { apiGet, apiPost, apiDelete } from './apiService';

const LOCAL_PROFILE_KEY = 'hissan_portfolio_profile';
const LOCAL_EXP_KEY = 'hissan_portfolio_experience';
const LOCAL_EDU_KEY = 'hissan_portfolio_education';
const LOCAL_SETTINGS_KEY = 'hissan_portfolio_settings';

function sanitizeProfileForFirestore(p: ProfileData): Record<string, unknown> {
  return {
    name: (p.name || 'Hissan Sethi').slice(0, 100),
    title: (p.title || 'Full Stack Web Developer').slice(0, 120),
    status: (p.status || 'Student').slice(0, 80),
    location: (p.location || 'Peshawar, Pakistan').slice(0, 120),
    bio: (p.bio || '').slice(0, 2000),
    philosophy: (p.philosophy || '').slice(0, 1000),
    email: (p.email || '').slice(0, 160),
    whatsapp: (p.whatsapp || '').slice(0, 40),
    linkedin: (p.linkedin || '').slice(0, 300),
    github: (p.github || '').slice(0, 300),
    avatarUrl: (p.avatarUrl || INITIAL_PROFILE.avatarUrl).slice(0, 1000),
    aboutPicUrl: (p.aboutPicUrl || INITIAL_PROFILE.aboutPicUrl || '').slice(0, 1000),
    availableForWork: Boolean(p.availableForWork),
    introHighlight: (p.introHighlight || '').slice(0, 500),
  };
}

function sanitizeSettingsForFirestore(s: PortfolioSettings): Record<string, unknown> {
  return {
    allowDirectMessages: Boolean(s.allowDirectMessages),
    displayFeaturedOnlyByDefault: Boolean(s.displayFeaturedOnlyByDefault),
    cloudinaryCloudName: (s.cloudinaryCloudName || '').slice(0, 100),
    cloudinaryUploadPreset: (s.cloudinaryUploadPreset || '').slice(0, 100),
  };
}

function getLocalCachedProfile(): Partial<ProfileData> {
  try {
    const raw = localStorage.getItem(LOCAL_PROFILE_KEY);
    return raw ? JSON.parse(raw) || {} : {};
  } catch {
    return {};
  }
}

// Profile (Firestore-first for global speed + instant local cache + server sync)
export async function fetchProfile(): Promise<ProfileData> {
  const localData = getLocalCachedProfile();

  // Parallel race: check Firestore (cached/network) and local Express API simultaneously
  const [firestoreResult, serverResult] = await Promise.allSettled([
    getFirestoreDoc<ProfileData>('portfolio', 'profile'),
    apiGet<ProfileData>('/api/profile'),
  ]);

  const remote = firestoreResult.status === 'fulfilled' ? firestoreResult.value : null;
  const serverProfile = serverResult.status === 'fulfilled' ? serverResult.value : null;

  const authoritative = remote && remote.name ? remote : serverProfile && serverProfile.name ? serverProfile : null;

  if (authoritative) {
    const merged: ProfileData = {
      ...INITIAL_PROFILE,
      ...localData,
      ...authoritative,
      avatarUrl: authoritative.avatarUrl || localData.avatarUrl || INITIAL_PROFILE.avatarUrl,
      aboutPicUrl: authoritative.aboutPicUrl || localData.aboutPicUrl || INITIAL_PROFILE.aboutPicUrl,
    };
    if (merged.whatsapp && merged.whatsapp.includes('342')) {
      merged.whatsapp = '+92 313 3492982';
    }
    localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(merged));
    return merged;
  }

  if (localData && (localData.name || localData.avatarUrl || localData.aboutPicUrl)) {
    const parsed: ProfileData = {
      ...INITIAL_PROFILE,
      ...localData,
      avatarUrl: localData.avatarUrl || INITIAL_PROFILE.avatarUrl,
      aboutPicUrl: localData.aboutPicUrl || INITIAL_PROFILE.aboutPicUrl,
    };
    if (parsed.whatsapp && parsed.whatsapp.includes('342')) {
      parsed.whatsapp = '+92 313 3492982';
    }
    localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(parsed));
    return parsed;
  }

  return INITIAL_PROFILE;
}

export async function saveProfile(profile: Partial<ProfileData>): Promise<ProfileData> {
  const baseProfile: ProfileData = {
    ...INITIAL_PROFILE,
    ...getLocalCachedProfile(),
  };

  const merged: ProfileData = {
    ...baseProfile,
    ...profile,
  };

  // Preserve avatarUrl and aboutPicUrl strictly independently
  if (profile.avatarUrl !== undefined && profile.avatarUrl !== null) {
    merged.avatarUrl = profile.avatarUrl;
  } else {
    merged.avatarUrl = baseProfile.avatarUrl || INITIAL_PROFILE.avatarUrl;
  }

  if (profile.aboutPicUrl !== undefined && profile.aboutPicUrl !== null) {
    merged.aboutPicUrl = profile.aboutPicUrl;
  } else {
    merged.aboutPicUrl = baseProfile.aboutPicUrl || INITIAL_PROFILE.aboutPicUrl;
  }

  // 1. Instant 0ms local cache write
  localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(merged));

  // 2. Persist in parallel to Firestore (when authenticated admin) and Express server
  const tasks: Promise<unknown>[] = [
    apiPost('/api/profile', merged).catch((err) => console.warn('Server profile write failed:', err)),
  ];

  if (isAuthenticatedAdmin()) {
    tasks.push(
      setFirestoreDoc('portfolio', 'profile', sanitizeProfileForFirestore(merged), true)
    );
  }

  await Promise.all(tasks);
  return merged;
}

// Experience
export async function fetchExperience(): Promise<Experience[]> {
  const [fsResult, srvResult] = await Promise.allSettled([
    listFirestoreCollection<Experience>(FIRESTORE_PATHS.EXPERIENCE, 50),
    apiGet<Experience[]>('/api/experience'),
  ]);

  const remote = fsResult.status === 'fulfilled' ? fsResult.value : [];
  if (remote && remote.length > 0) {
    localStorage.setItem(LOCAL_EXP_KEY, JSON.stringify(remote));
    return remote;
  }

  const serverExp = srvResult.status === 'fulfilled' ? srvResult.value : null;
  if (serverExp && Array.isArray(serverExp) && serverExp.length > 0) {
    localStorage.setItem(LOCAL_EXP_KEY, JSON.stringify(serverExp));
    return serverExp;
  }

  const stored = localStorage.getItem(LOCAL_EXP_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      // fallback
    }
  }
  return INITIAL_EXPERIENCE;
}

export async function saveExperience(exp: Experience): Promise<Experience> {
  const safeId = exp.id.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  const cleanExp: Experience = { ...exp, id: safeId };

  const current = await fetchExperience();
  const index = current.findIndex((item) => item.id === cleanExp.id);
  const updated = index >= 0 ? [...current] : [cleanExp, ...current];
  if (index >= 0) updated[index] = cleanExp;

  localStorage.setItem(LOCAL_EXP_KEY, JSON.stringify(updated));

  const tasks: Promise<unknown>[] = [
    apiPost('/api/experience', cleanExp).catch((err) => console.warn('Server experience save failed:', err)),
  ];

  if (isAuthenticatedAdmin()) {
    tasks.push(
      setFirestoreDoc(
        FIRESTORE_PATHS.EXPERIENCE,
        safeId,
        {
          id: safeId,
          position: (cleanExp.position || '').slice(0, 150),
          company: (cleanExp.company || '').slice(0, 150),
          description: (cleanExp.description || '').slice(0, 2000),
          startDate: (cleanExp.startDate || '').slice(0, 60),
          endDate: (cleanExp.endDate || '').slice(0, 60),
          current: Boolean(cleanExp.current),
          technologies: (cleanExp.technologies || []).slice(0, 20).map((t) => String(t)),
        },
        false
      )
    );
  }

  await Promise.all(tasks);
  return cleanExp;
}

export async function deleteExperienceById(id: string): Promise<boolean> {
  const current = await fetchExperience();
  const updated = current.filter((item) => item.id !== id);
  localStorage.setItem(LOCAL_EXP_KEY, JSON.stringify(updated));

  const tasks: Promise<unknown>[] = [
    apiDelete(`/api/experience/${id}`).catch((err) => console.warn('Server experience delete failed:', err)),
  ];

  if (isAuthenticatedAdmin()) {
    tasks.push(deleteFirestoreDoc(FIRESTORE_PATHS.EXPERIENCE, id));
  }

  await Promise.all(tasks);
  return true;
}

// Education
export async function fetchEducation(): Promise<Education[]> {
  const [fsResult, srvResult] = await Promise.allSettled([
    listFirestoreCollection<Education>(FIRESTORE_PATHS.EDUCATION, 50),
    apiGet<Education[]>('/api/education'),
  ]);

  const remote = fsResult.status === 'fulfilled' ? fsResult.value : [];
  if (remote && remote.length > 0) {
    localStorage.setItem(LOCAL_EDU_KEY, JSON.stringify(remote));
    return remote;
  }

  const serverEdu = srvResult.status === 'fulfilled' ? srvResult.value : null;
  if (serverEdu && Array.isArray(serverEdu) && serverEdu.length > 0) {
    localStorage.setItem(LOCAL_EDU_KEY, JSON.stringify(serverEdu));
    return serverEdu;
  }

  const stored = localStorage.getItem(LOCAL_EDU_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      // fallback
    }
  }
  return INITIAL_EDUCATION;
}

export async function saveEducation(edu: Education): Promise<Education> {
  const safeId = edu.id.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  const cleanEdu: Education = { ...edu, id: safeId };

  const current = await fetchEducation();
  const index = current.findIndex((item) => item.id === cleanEdu.id);
  const updated = index >= 0 ? [...current] : [cleanEdu, ...current];
  if (index >= 0) updated[index] = cleanEdu;

  localStorage.setItem(LOCAL_EDU_KEY, JSON.stringify(updated));

  const tasks: Promise<unknown>[] = [
    apiPost('/api/education', cleanEdu).catch((err) => console.warn('Server education save failed:', err)),
  ];

  if (isAuthenticatedAdmin()) {
    tasks.push(
      setFirestoreDoc(
        FIRESTORE_PATHS.EDUCATION,
        safeId,
        {
          id: safeId,
          institution: (cleanEdu.institution || '').slice(0, 200),
          degree: (cleanEdu.degree || '').slice(0, 150),
          field: (cleanEdu.field || '').slice(0, 150),
          startYear: (cleanEdu.startYear || '').slice(0, 20),
          endYear: (cleanEdu.endYear || '').slice(0, 20),
          current: Boolean(cleanEdu.current),
          ...(cleanEdu.description !== undefined ? { description: cleanEdu.description.slice(0, 1000) } : {}),
        },
        false
      )
    );
  }

  await Promise.all(tasks);
  return cleanEdu;
}

export async function deleteEducationById(id: string): Promise<boolean> {
  const current = await fetchEducation();
  const updated = current.filter((item) => item.id !== id);
  localStorage.setItem(LOCAL_EDU_KEY, JSON.stringify(updated));

  const tasks: Promise<unknown>[] = [
    apiDelete(`/api/education/${id}`).catch((err) => console.warn('Server education delete failed:', err)),
  ];

  if (isAuthenticatedAdmin()) {
    tasks.push(deleteFirestoreDoc(FIRESTORE_PATHS.EDUCATION, id));
  }

  await Promise.all(tasks);
  return true;
}

// Settings
export async function fetchSettings(): Promise<PortfolioSettings> {
  const [fsResult, srvResult] = await Promise.allSettled([
    getFirestoreDoc<PortfolioSettings>('portfolio', 'settings'),
    apiGet<PortfolioSettings>('/api/settings'),
  ]);

  const remote = fsResult.status === 'fulfilled' ? fsResult.value : null;
  if (remote) {
    const merged = { ...INITIAL_SETTINGS, ...remote };
    localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(merged));
    return merged;
  }

  const serverSettings = srvResult.status === 'fulfilled' ? srvResult.value : null;
  if (serverSettings) {
    const merged = { ...INITIAL_SETTINGS, ...serverSettings };
    localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(merged));
    return merged;
  }

  const stored = localStorage.getItem(LOCAL_SETTINGS_KEY);
  if (stored) {
    try {
      return { ...INITIAL_SETTINGS, ...JSON.parse(stored) };
    } catch {
      // fallback
    }
  }
  return INITIAL_SETTINGS;
}

export async function saveSettings(settings: PortfolioSettings): Promise<PortfolioSettings> {
  localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(settings));

  const tasks: Promise<unknown>[] = [
    apiPost('/api/settings', settings).catch((err) => console.warn('Server settings write failed:', err)),
  ];

  if (isAuthenticatedAdmin()) {
    tasks.push(setFirestoreDoc('portfolio', 'settings', sanitizeSettingsForFirestore(settings), true));
  }

  await Promise.all(tasks);
  return settings;
}
