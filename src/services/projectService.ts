import { Project } from '../types';
import {
  FIRESTORE_PATHS,
  listFirestoreCollection,
  setFirestoreDoc,
  deleteFirestoreDoc,
  isAuthenticatedAdmin,
} from '../firebase/database';
import { INITIAL_PROJECTS } from '../data/initialData';
import { apiGet, apiPost, apiDelete } from './apiService';

const LOCAL_PROJECTS_KEY = 'hissan_portfolio_projects';

function getLocalProjects(): Project[] {
  const stored = localStorage.getItem(LOCAL_PROJECTS_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      // fallback
    }
  }
  localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(INITIAL_PROJECTS));
  return INITIAL_PROJECTS;
}

function saveLocalProjects(projects: Project[]): void {
  localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(projects));
}

function sanitizeProjectForFirestore(project: Project, safeId: string): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    id: safeId,
    title: (project.title || 'Untitled Project').slice(0, 150),
    description: (project.description || '').slice(0, 1500),
    image: (project.image || '').slice(0, 1000),
    technologies: (project.technologies || []).slice(0, 30).map((t) => String(t)),
    category: (project.category || 'Web Application').slice(0, 80),
    liveUrl: (project.liveUrl || '').slice(0, 500),
    githubUrl: (project.githubUrl || '').slice(0, 500),
    featured: Boolean(project.featured),
    order: typeof project.order === 'number' ? project.order : 99,
    createdAt: (project.createdAt || new Date().toISOString().slice(0, 10)).slice(0, 40),
  };
  if (project.subtitle !== undefined) payload.subtitle = project.subtitle.slice(0, 200);
  if (project.longDescription !== undefined) payload.longDescription = project.longDescription.slice(0, 5000);
  if (project.screenshots !== undefined) {
    payload.screenshots = project.screenshots.slice(0, 10).map((s) => String(s));
  }
  if (project.features !== undefined) {
    payload.features = project.features.slice(0, 20).map((f) => String(f));
  }
  return payload;
}

export async function fetchProjects(): Promise<Project[]> {
  const [fsResult, srvResult] = await Promise.allSettled([
    listFirestoreCollection<Project>(FIRESTORE_PATHS.PROJECTS, 50, 'order', 'asc'),
    apiGet<Project[]>('/api/projects'),
  ]);

  const remote = fsResult.status === 'fulfilled' ? fsResult.value : [];
  if (remote && remote.length > 0) {
    saveLocalProjects(remote);
    return remote;
  }

  const serverProjects = srvResult.status === 'fulfilled' ? srvResult.value : null;
  if (serverProjects && Array.isArray(serverProjects) && serverProjects.length > 0) {
    saveLocalProjects(serverProjects);
    return serverProjects;
  }

  return getLocalProjects();
}

export async function fetchProjectById(id: string): Promise<Project | null> {
  const projects = await fetchProjects();
  return projects.find((p) => p.id === id) || null;
}

export async function saveProject(project: Project): Promise<Project> {
  const safeId = project.id.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  const cleanProject: Project = { ...project, id: safeId };

  const currentProjects = await fetchProjects();
  const existingIndex = currentProjects.findIndex((p) => p.id === cleanProject.id);

  let updatedProjects: Project[];
  if (existingIndex >= 0) {
    updatedProjects = [...currentProjects];
    updatedProjects[existingIndex] = cleanProject;
  } else {
    updatedProjects = [cleanProject, ...currentProjects];
  }

  saveLocalProjects(updatedProjects);

  const tasks: Promise<unknown>[] = [
    apiPost('/api/projects', cleanProject).catch((err) => console.warn('Server project save failed:', err)),
  ];

  if (isAuthenticatedAdmin()) {
    tasks.push(setFirestoreDoc(FIRESTORE_PATHS.PROJECTS, safeId, sanitizeProjectForFirestore(cleanProject, safeId), true));
  }

  await Promise.all(tasks);
  return cleanProject;
}

export async function deleteProjectById(id: string): Promise<boolean> {
  const currentProjects = await fetchProjects();
  const updatedProjects = currentProjects.filter((p) => p.id !== id);
  saveLocalProjects(updatedProjects);

  const tasks: Promise<unknown>[] = [
    apiDelete(`/api/projects/${id}`).catch((err) => console.warn('Server project delete failed:', err)),
  ];

  if (isAuthenticatedAdmin()) {
    tasks.push(deleteFirestoreDoc(FIRESTORE_PATHS.PROJECTS, id));
  }

  await Promise.all(tasks);
  return true;
}
