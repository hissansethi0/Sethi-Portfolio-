import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  Project,
  Skill,
  Experience,
  Education,
  ContactMessage,
  ProfileData,
  PortfolioSettings,
} from '../types';
import { fetchProjects, saveProject, deleteProjectById } from '../services/projectService';
import { fetchSkills, saveSkill, deleteSkillById } from '../services/skillService';
import { fetchMessages, sendMessage, markMessageRead, deleteMessageById } from '../services/messageService';
import {
  fetchProfile,
  saveProfile,
  fetchExperience,
  saveExperience,
  deleteExperienceById,
  fetchEducation,
  saveEducation,
  deleteEducationById,
  fetchSettings,
  saveSettings,
} from '../services/profileService';
import {
  INITIAL_PROFILE,
  INITIAL_SETTINGS,
  INITIAL_PROJECTS,
  INITIAL_SKILLS,
  INITIAL_EXPERIENCE,
  INITIAL_EDUCATION,
} from '../data/initialData';
import {
  FIRESTORE_PATHS,
  subscribeFirestoreDoc,
  subscribeFirestoreCollection,
  isAuthenticatedAdmin,
} from '../firebase/database';
import { isFirebaseConfigured } from '../firebase/config';
import { useAuth } from './AuthContext';

interface PortfolioContextType {
  profile: ProfileData;
  projects: Project[];
  skills: Skill[];
  experience: Experience[];
  education: Education[];
  messages: ContactMessage[];
  settings: PortfolioSettings;
  loading: boolean;
  refreshAll: () => Promise<void>;
  syncAllToCloud: () => Promise<void>;
  updateProfile: (updates: Partial<ProfileData>) => Promise<void>;
  addOrUpdateProject: (project: Project) => Promise<void>;
  removeProject: (id: string) => Promise<void>;
  addOrUpdateSkill: (skill: Skill) => Promise<void>;
  removeSkill: (id: string) => Promise<void>;
  addOrUpdateExperience: (exp: Experience) => Promise<void>;
  removeExperience: (id: string) => Promise<void>;
  addOrUpdateEducation: (edu: Education) => Promise<void>;
  removeEducation: (id: string) => Promise<void>;
  sendContactMessage: (data: Omit<ContactMessage, 'id' | 'timestamp' | 'read'>) => Promise<ContactMessage>;
  toggleMessageRead: (id: string, read: boolean) => Promise<void>;
  removeMessage: (id: string) => Promise<void>;
  updatePortfolioSettings: (settings: PortfolioSettings) => Promise<void>;
}

const PortfolioContext = createContext<PortfolioContextType | undefined>(undefined);

const getInitialState = <T,>(key: string, fallback: T): T => {
  if (typeof window === 'undefined') return fallback;
  try {
    const item = localStorage.getItem(key);
    if (!item) return fallback;
    return JSON.parse(item);
  } catch {
    return fallback;
  }
};

export const PortfolioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady } = useAuth();
  const [profile, setProfile] = useState<ProfileData>(() =>
    getInitialState('hissan_portfolio_profile', INITIAL_PROFILE)
  );
  const [projects, setProjects] = useState<Project[]>(() =>
    getInitialState('hissan_portfolio_projects', INITIAL_PROJECTS)
  );
  const [skills, setSkills] = useState<Skill[]>(() =>
    getInitialState('hissan_portfolio_skills', INITIAL_SKILLS)
  );
  const [experience, setExperience] = useState<Experience[]>(() =>
    getInitialState('hissan_portfolio_experience', INITIAL_EXPERIENCE)
  );
  const [education, setEducation] = useState<Education[]>(() =>
    getInitialState('hissan_portfolio_education', INITIAL_EDUCATION)
  );
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [settings, setSettings] = useState<PortfolioSettings>(() =>
    getInitialState('hissan_portfolio_settings', INITIAL_SETTINGS)
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  const refreshAll = useCallback(async () => {
    try {
      const [profData, projData, skillData, expData, eduData, settData] = await Promise.all([
        fetchProfile(),
        fetchProjects(),
        fetchSkills(),
        fetchExperience(),
        fetchEducation(),
        fetchSettings(),
      ]);

      if (profData) setProfile(profData);
      if (projData && projData.length > 0) setProjects(projData);
      if (skillData && skillData.length > 0) setSkills(skillData);
      if (expData && expData.length > 0) setExperience(expData);
      if (eduData && eduData.length > 0) setEducation(eduData);
      if (settData) setSettings(settData);

      if (isAuthenticatedAdmin() || (user && user.isMock)) {
        const msgData = await fetchMessages();
        if (msgData) setMessages(msgData);
      }
    } catch (err) {
      console.warn('Error refreshing portfolio data:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Public real-time Firestore listeners (0ms cache + instant multi-device push)
  useEffect(() => {
    refreshAll();

    if (!isFirebaseConfigured()) {
      return undefined;
    }

    const unsubProfile = subscribeFirestoreDoc<ProfileData>(
      'portfolio',
      'profile',
      (data) => {
        if (data && data.name) {
          setProfile((prev) => {
            const merged = {
              ...INITIAL_PROFILE,
              ...prev,
              ...data,
              avatarUrl: data.avatarUrl || prev.avatarUrl || INITIAL_PROFILE.avatarUrl,
              aboutPicUrl: data.aboutPicUrl || prev.aboutPicUrl || INITIAL_PROFILE.aboutPicUrl,
            };
            localStorage.setItem('hissan_portfolio_profile', JSON.stringify(merged));
            return merged;
          });
        }
      },
      (err) => setAsyncError(err)
    );

    const unsubSettings = subscribeFirestoreDoc<PortfolioSettings>(
      'portfolio',
      'settings',
      (data) => {
        if (data) {
          const merged = { ...INITIAL_SETTINGS, ...data };
          setSettings(merged);
          localStorage.setItem('hissan_portfolio_settings', JSON.stringify(merged));
        }
      },
      (err) => setAsyncError(err)
    );

    const unsubProjects = subscribeFirestoreCollection<Project>(
      FIRESTORE_PATHS.PROJECTS,
      50,
      (items) => {
        if (items.length > 0) {
          setProjects(items);
          localStorage.setItem('hissan_portfolio_projects', JSON.stringify(items));
        }
      },
      'order',
      'asc',
      (err) => setAsyncError(err)
    );

    const unsubSkills = subscribeFirestoreCollection<Skill>(
      FIRESTORE_PATHS.SKILLS,
      100,
      (items) => {
        if (items.length > 0) {
          setSkills(items);
          localStorage.setItem('hissan_portfolio_skills', JSON.stringify(items));
        }
      },
      undefined,
      'asc',
      (err) => setAsyncError(err)
    );

    const unsubExperience = subscribeFirestoreCollection<Experience>(
      FIRESTORE_PATHS.EXPERIENCE,
      50,
      (items) => {
        if (items.length > 0) {
          setExperience(items);
          localStorage.setItem('hissan_portfolio_experience', JSON.stringify(items));
        }
      },
      undefined,
      'asc',
      (err) => setAsyncError(err)
    );

    const unsubEducation = subscribeFirestoreCollection<Education>(
      FIRESTORE_PATHS.EDUCATION,
      50,
      (items) => {
        if (items.length > 0) {
          setEducation(items);
          localStorage.setItem('hissan_portfolio_education', JSON.stringify(items));
        }
      },
      undefined,
      'asc',
      (err) => setAsyncError(err)
    );

    return () => {
      unsubProfile();
      unsubSettings();
      unsubProjects();
      unsubSkills();
      unsubExperience();
      unsubEducation();
    };
  }, [refreshAll]);

  // Admin-gated live listener for visitor messages (only runs when authReady && verified admin)
  const isVerifiedAdminUser = Boolean(authReady && user && !user.isMock && user.emailVerified);
  useEffect(() => {
    if (!isFirebaseConfigured() || !isVerifiedAdminUser) {
      return undefined;
    }

    const unsubMessages = subscribeFirestoreCollection<ContactMessage>(
      FIRESTORE_PATHS.MESSAGES,
      100,
      (items) => {
        setMessages(items);
        localStorage.setItem('hissan_portfolio_messages', JSON.stringify(items));
      },
      'createdAt',
      'desc',
      (err) => setAsyncError(err)
    );

    return () => {
      unsubMessages();
    };
  }, [isVerifiedAdminUser]);

  const updateProfile = async (updates: Partial<ProfileData>) => {
    // 1. Optimistically update local React state immediately
    setProfile((prev) => {
      const merged = { ...prev, ...updates };
      if (updates.avatarUrl !== undefined && updates.avatarUrl !== null) {
        merged.avatarUrl = updates.avatarUrl;
      }
      if (updates.aboutPicUrl !== undefined && updates.aboutPicUrl !== null) {
        merged.aboutPicUrl = updates.aboutPicUrl;
      }
      return merged;
    });

    // 2. Persist atomically to localStorage, Express API, and Firestore
    const saved = await saveProfile(updates);
    setProfile(saved);
  };

  const syncAllToCloud = async () => {
    if (!isAuthenticatedAdmin()) {
      throw new Error('Please sign in with Google (hissansethi0@gmail.com) to sync data to Cloud Firestore.');
    }
    await Promise.all([
      saveProfile(profile),
      saveSettings(settings),
      ...projects.map((p) => saveProject(p)),
      ...skills.map((s) => saveSkill(s)),
      ...experience.map((e) => saveExperience(e)),
      ...education.map((ed) => saveEducation(ed)),
    ]);
  };

  const addOrUpdateProject = async (project: Project) => {
    await saveProject(project);
    const updated = await fetchProjects();
    setProjects(updated);
  };

  const removeProject = async (id: string) => {
    await deleteProjectById(id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
  };

  const addOrUpdateSkill = async (skill: Skill) => {
    await saveSkill(skill);
    const updated = await fetchSkills();
    setSkills(updated);
  };

  const removeSkill = async (id: string) => {
    await deleteSkillById(id);
    setSkills((prev) => prev.filter((s) => s.id !== id));
  };

  const addOrUpdateExperience = async (exp: Experience) => {
    await saveExperience(exp);
    const updated = await fetchExperience();
    setExperience(updated);
  };

  const removeExperience = async (id: string) => {
    await deleteExperienceById(id);
    setExperience((prev) => prev.filter((e) => e.id !== id));
  };

  const addOrUpdateEducation = async (edu: Education) => {
    await saveEducation(edu);
    const updated = await fetchEducation();
    setEducation(updated);
  };

  const removeEducation = async (id: string) => {
    await deleteEducationById(id);
    setEducation((prev) => prev.filter((e) => e.id !== id));
  };

  const sendContactMessage = async (data: Omit<ContactMessage, 'id' | 'timestamp' | 'read'>) => {
    const newMsg = await sendMessage(data);
    setMessages((prev) => [newMsg, ...prev]);
    return newMsg;
  };

  const toggleMessageRead = async (id: string, read: boolean) => {
    await markMessageRead(id, read);
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, read } : m)));
  };

  const removeMessage = async (id: string) => {
    await deleteMessageById(id);
    setMessages((prev) => prev.filter((m) => m.id !== id));
  };

  const updatePortfolioSettings = async (newSettings: PortfolioSettings) => {
    setSettings(newSettings);
    await saveSettings(newSettings);
  };

  return (
    <PortfolioContext.Provider
      value={{
        profile,
        projects,
        skills,
        experience,
        education,
        messages,
        settings,
        loading,
        refreshAll,
        syncAllToCloud,
        updateProfile,
        addOrUpdateProject,
        removeProject,
        addOrUpdateSkill,
        removeSkill,
        addOrUpdateExperience,
        removeExperience,
        addOrUpdateEducation,
        removeEducation,
        sendContactMessage,
        toggleMessageRead,
        removeMessage,
        updatePortfolioSettings,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
};

export const usePortfolio = (): PortfolioContextType => {
  const context = useContext(PortfolioContext);
  if (!context) {
    throw new Error('usePortfolio must be used within a PortfolioProvider');
  }
  return context;
};
