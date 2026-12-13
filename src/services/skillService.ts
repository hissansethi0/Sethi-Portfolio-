import { Skill } from '../types';
import {
  FIRESTORE_PATHS,
  listFirestoreCollection,
  setFirestoreDoc,
  deleteFirestoreDoc,
  isAuthenticatedAdmin,
} from '../firebase/database';
import { INITIAL_SKILLS } from '../data/initialData';
import { apiGet, apiPost, apiDelete } from './apiService';

const LOCAL_SKILLS_KEY = 'hissan_portfolio_skills';

function getLocalSkills(): Skill[] {
  const stored = localStorage.getItem(LOCAL_SKILLS_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      // fallback
    }
  }
  localStorage.setItem(LOCAL_SKILLS_KEY, JSON.stringify(INITIAL_SKILLS));
  return INITIAL_SKILLS;
}

function saveLocalSkills(skills: Skill[]): void {
  localStorage.setItem(LOCAL_SKILLS_KEY, JSON.stringify(skills));
}

export async function fetchSkills(): Promise<Skill[]> {
  const [fsResult, srvResult] = await Promise.allSettled([
    listFirestoreCollection<Skill>(FIRESTORE_PATHS.SKILLS, 100),
    apiGet<Skill[]>('/api/skills'),
  ]);

  const remote = fsResult.status === 'fulfilled' ? fsResult.value : [];
  if (remote && remote.length > 0) {
    saveLocalSkills(remote);
    return remote;
  }

  const serverSkills = srvResult.status === 'fulfilled' ? srvResult.value : null;
  if (serverSkills && Array.isArray(serverSkills) && serverSkills.length > 0) {
    saveLocalSkills(serverSkills);
    return serverSkills;
  }

  return getLocalSkills();
}

export async function saveSkill(skill: Skill): Promise<Skill> {
  const safeId = skill.id.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  const cleanSkill: Skill = { ...skill, id: safeId };

  const currentSkills = await fetchSkills();
  const existingIndex = currentSkills.findIndex((s) => s.id === cleanSkill.id);

  let updatedSkills: Skill[];
  if (existingIndex >= 0) {
    updatedSkills = [...currentSkills];
    updatedSkills[existingIndex] = cleanSkill;
  } else {
    updatedSkills = [...currentSkills, cleanSkill];
  }

  saveLocalSkills(updatedSkills);

  const tasks: Promise<unknown>[] = [
    apiPost('/api/skills', cleanSkill).catch((err) => console.warn('Server skill save failed:', err)),
  ];

  if (isAuthenticatedAdmin()) {
    const payload: Record<string, unknown> = {
      id: safeId,
      name: (cleanSkill.name || '').slice(0, 100),
      category: cleanSkill.category,
    };
    if (cleanSkill.proficiency !== undefined) {
      payload.proficiency = Math.max(0, Math.min(100, Number(cleanSkill.proficiency)));
    }
    if (cleanSkill.iconName !== undefined) payload.iconName = cleanSkill.iconName.slice(0, 60);
    if (cleanSkill.description !== undefined) payload.description = cleanSkill.description.slice(0, 500);

    tasks.push(setFirestoreDoc(FIRESTORE_PATHS.SKILLS, safeId, payload, false));
  }

  await Promise.all(tasks);
  return cleanSkill;
}

export async function deleteSkillById(id: string): Promise<boolean> {
  const currentSkills = await fetchSkills();
  const updatedSkills = currentSkills.filter((s) => s.id !== id);
  saveLocalSkills(updatedSkills);

  const tasks: Promise<unknown>[] = [
    apiDelete(`/api/skills/${id}`).catch((err) => console.warn('Server skill delete failed:', err)),
  ];

  if (isAuthenticatedAdmin()) {
    tasks.push(deleteFirestoreDoc(FIRESTORE_PATHS.SKILLS, id));
  }

  await Promise.all(tasks);
  return true;
}
