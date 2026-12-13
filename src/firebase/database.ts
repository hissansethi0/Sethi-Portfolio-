import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from './config';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const FIRESTORE_PATHS = {
  PROFILE_DOC: 'portfolio/profile',
  SETTINGS_DOC: 'portfolio/settings',
  PROJECTS: 'projects',
  SKILLS: 'skills',
  EXPERIENCE: 'experience',
  EDUCATION: 'education',
  MESSAGES: 'messages',
} as const;

export function isAuthenticatedAdmin(): boolean {
  const user = auth.currentUser;
  if (!user) return false;
  return Boolean(user.emailVerified);
}

/**
 * Removes undefined values before writing to Firestore (prevents invalid-argument errors)
 */
export function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      clean[key] = val;
    }
  }
  return clean;
}

export async function getFirestoreDoc<T>(collectionName: string, docId: string): Promise<T | null> {
  if (!isFirebaseConfigured()) return null;
  const fullPath = `${collectionName}/${docId}`;
  try {
    const snap = await getDoc(doc(db, collectionName, docId));
    if (snap.exists()) {
      return snap.data() as T;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, fullPath);
  }
}

export async function firestoreDocExists(collectionName: string, docId: string): Promise<boolean> {
  if (!isFirebaseConfigured()) return false;
  try {
    const snap = await getDoc(doc(db, collectionName, docId));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function setFirestoreDoc<T extends Record<string, unknown>>(
  collectionName: string,
  docId: string,
  data: T,
  includeTimestamp: boolean = true
): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const fullPath = `${collectionName}/${docId}`;
  const payload = stripUndefined({
    ...data,
    ...(includeTimestamp ? { updatedAt: serverTimestamp() } : {}),
  });
  try {
    await setDoc(doc(db, collectionName, docId), payload, { merge: false });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, fullPath);
  }
}

export async function updateFirestoreDoc(
  collectionName: string,
  docId: string,
  updates: Record<string, unknown>,
  includeTimestamp: boolean = false
): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const fullPath = `${collectionName}/${docId}`;
  const payload = stripUndefined({
    ...updates,
    ...(includeTimestamp ? { updatedAt: serverTimestamp() } : {}),
  });
  try {
    await updateDoc(doc(db, collectionName, docId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, fullPath);
  }
}

export async function deleteFirestoreDoc(collectionName: string, docId: string): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const fullPath = `${collectionName}/${docId}`;
  try {
    await deleteDoc(doc(db, collectionName, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, fullPath);
  }
}

export async function listFirestoreCollection<T>(
  collectionName: string,
  maxLimit: number = 50,
  orderField?: string,
  orderDir: 'asc' | 'desc' = 'asc'
): Promise<T[]> {
  if (!isFirebaseConfigured()) return [];
  try {
    const colRef = collection(db, collectionName);
    const q = orderField
      ? query(colRef, orderBy(orderField, orderDir), limit(maxLimit))
      : query(colRef, limit(maxLimit));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return normalizeTimestamps({ ...data, id: d.id }) as T;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionName);
  }
}

export async function createFirestoreMessage(
  messageId: string,
  data: { name: string; email: string; subject: string; message: string }
): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const fullPath = `${FIRESTORE_PATHS.MESSAGES}/${messageId}`;
  const payload = {
    id: messageId,
    name: data.name.slice(0, 120),
    email: data.email.slice(0, 160),
    subject: data.subject.slice(0, 200),
    message: data.message.slice(0, 3000),
    read: false,
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, FIRESTORE_PATHS.MESSAGES, messageId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, fullPath);
  }
}

export function subscribeFirestoreDoc<T>(
  collectionName: string,
  docId: string,
  callback: (data: T | null) => void,
  onPermissionError?: (err: Error) => void
): Unsubscribe {
  if (!isFirebaseConfigured()) return () => {};
  const fullPath = `${collectionName}/${docId}`;
  return onSnapshot(
    doc(db, collectionName, docId),
    (snap) => {
      if (snap.exists()) {
        callback(normalizeTimestamps(snap.data() as Record<string, unknown>) as T);
      } else {
        callback(null);
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, fullPath);
      } catch (wrapped) {
        if (onPermissionError && wrapped instanceof Error) {
          onPermissionError(wrapped);
        }
      }
    }
  );
}

export function subscribeFirestoreCollection<T>(
  collectionName: string,
  maxLimit: number,
  callback: (items: T[]) => void,
  orderField?: string,
  orderDir: 'asc' | 'desc' = 'asc',
  onPermissionError?: (err: Error) => void
): Unsubscribe {
  if (!isFirebaseConfigured()) return () => {};
  const colRef = collection(db, collectionName);
  const q = orderField
    ? query(colRef, orderBy(orderField, orderDir), limit(maxLimit))
    : query(colRef, limit(maxLimit));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) =>
        normalizeTimestamps({ ...(d.data() as Record<string, unknown>), id: d.id }) as T
      );
      callback(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, collectionName);
      } catch (wrapped) {
        if (onPermissionError && wrapped instanceof Error) {
          onPermissionError(wrapped);
        }
      }
    }
  );
}

function normalizeTimestamps(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = { ...obj };
  if (result.createdAt instanceof Timestamp) {
    if (result.timestamp === undefined) {
      result.timestamp = result.createdAt.toMillis();
    }
    result.createdAt = result.createdAt.toDate().toISOString().slice(0, 10);
  }
  if (result.updatedAt instanceof Timestamp) {
    delete result.updatedAt;
  }
  return result;
}
