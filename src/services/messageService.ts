import { ContactMessage } from '../types';
import {
  FIRESTORE_PATHS,
  listFirestoreCollection,
  createFirestoreMessage,
  updateFirestoreDoc,
  deleteFirestoreDoc,
  firestoreDocExists,
  isAuthenticatedAdmin,
} from '../firebase/database';
import { apiGet, apiPost, apiPatch, apiDelete } from './apiService';

const LOCAL_MESSAGES_KEY = 'hissan_portfolio_messages';

const INITIAL_MESSAGES: ContactMessage[] = [
  {
    id: 'msg-demo-1',
    name: 'Ahmed Khan',
    email: 'ahmed.k@example.com',
    subject: 'Web Application Collaboration Inquiry',
    message:
      'Salam Hissan! I came across your HS Cloud and Sethi Tech Store projects. We are currently looking for a full-stack React developer to help build an intuitive dashboard for our Peshawar logistics business. Would love to discuss availability.',
    timestamp: Date.now() - 86400000 * 2,
    read: false,
  },
  {
    id: 'msg-demo-2',
    name: 'Sarah Jenkins',
    email: 'sarah.j@globaltech.co',
    subject: 'Impressive Netlify Showcase',
    message:
      'Hello Hissan, really liked the clean aesthetic and quick response time on your fragrance and calculation websites. Are you open to remote contract opportunities?',
    timestamp: Date.now() - 86400000 * 5,
    read: true,
  },
];

function getLocalMessages(): ContactMessage[] {
  const stored = localStorage.getItem(LOCAL_MESSAGES_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      // fallback
    }
  }
  localStorage.setItem(LOCAL_MESSAGES_KEY, JSON.stringify(INITIAL_MESSAGES));
  return INITIAL_MESSAGES;
}

function saveLocalMessages(messages: ContactMessage[]): void {
  localStorage.setItem(LOCAL_MESSAGES_KEY, JSON.stringify(messages));
}

export async function sendMessage(
  data: Omit<ContactMessage, 'id' | 'timestamp' | 'read'>
): Promise<ContactMessage> {
  const msgId = 'msg_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
  const newMsg: ContactMessage = {
    id: msgId,
    ...data,
    timestamp: Date.now(),
    read: false,
  };

  // Write in parallel to Cloud Firestore (public create rule) and Express server
  await Promise.all([
    createFirestoreMessage(msgId, data),
    apiPost<{ success: boolean; message: ContactMessage }>('/api/messages', data).catch((err) =>
      console.warn('Server message post failed:', err)
    ),
  ]);

  const current = getLocalMessages();
  saveLocalMessages([newMsg, ...current]);
  return newMsg;
}

export async function fetchMessages(): Promise<ContactMessage[]> {
  if (isAuthenticatedAdmin()) {
    try {
      const remoteList = await listFirestoreCollection<ContactMessage>(
        FIRESTORE_PATHS.MESSAGES,
        100,
        'createdAt',
        'desc'
      );
      if (remoteList && remoteList.length > 0) {
        saveLocalMessages(remoteList);
        return remoteList;
      }
    } catch (err) {
      console.warn('Firestore messages fetch warning:', err);
    }
  }

  try {
    const serverMessages = await apiGet<ContactMessage[]>('/api/messages');
    if (serverMessages && Array.isArray(serverMessages) && serverMessages.length > 0) {
      saveLocalMessages(serverMessages);
      return serverMessages;
    }
  } catch (err) {
    console.warn('Server messages fetch failed:', err);
  }

  return getLocalMessages();
}

export async function markMessageRead(id: string, read: boolean = true): Promise<void> {
  const messages = getLocalMessages();
  const updated = messages.map((m) => (m.id === id ? { ...m, read } : m));
  saveLocalMessages(updated);

  const tasks: Promise<unknown>[] = [
    apiPatch(`/api/messages/${id}`, { read }).catch((err) => console.warn('Server message mark read failed:', err)),
  ];

  if (isAuthenticatedAdmin()) {
    const existsInFirestore = await firestoreDocExists(FIRESTORE_PATHS.MESSAGES, id);
    if (existsInFirestore) {
      tasks.push(updateFirestoreDoc(FIRESTORE_PATHS.MESSAGES, id, { read }, false));
    }
  }

  await Promise.all(tasks);
}

export async function deleteMessageById(id: string): Promise<void> {
  const messages = getLocalMessages();
  const updated = messages.filter((m) => m.id !== id);
  saveLocalMessages(updated);

  const tasks: Promise<unknown>[] = [
    apiDelete(`/api/messages/${id}`).catch((err) => console.warn('Server message delete failed:', err)),
  ];

  if (isAuthenticatedAdmin()) {
    const existsInFirestore = await firestoreDocExists(FIRESTORE_PATHS.MESSAGES, id);
    if (existsInFirestore) {
      tasks.push(deleteFirestoreDoc(FIRESTORE_PATHS.MESSAGES, id));
    }
  }

  await Promise.all(tasks);
}
