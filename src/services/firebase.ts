import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  deleteDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { TripLog, UserPreferences } from '../types/geo';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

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

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    return true;
  }
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function sanitizeUserPreferences(prefs: UserPreferences) {
  return {
    selectedDistrict: prefs.selectedDistrict.slice(0, 60),
    activeLayers: prefs.activeLayers.slice(0, 6).map((l) => String(l).slice(0, 40)),
    selectedSeason: prefs.selectedSeason,
    trafficFilter: prefs.trafficFilter,
    showTrafficLayer: Boolean(prefs.showTrafficLayer),
    highContrast: Boolean(prefs.highContrast),
    textScale: prefs.textScale,
    voiceEnabled: Boolean(prefs.voiceEnabled),
    savedPlaceIds: prefs.savedPlaceIds.slice(0, 50).map((id) => String(id).slice(0, 128)),
    dashboardWidgets: prefs.dashboardWidgets.slice(0, 10).map((w) => String(w).slice(0, 60)),
  };
}

export function subscribeUserProfile(
  uid: string,
  onData: (prefs: UserPreferences | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      const d = snapshot.data();
      onData({
        selectedDistrict: d.selectedDistrict,
        activeLayers: d.activeLayers,
        selectedSeason: d.selectedSeason,
        trafficFilter: d.trafficFilter,
        showTrafficLayer: d.showTrafficLayer,
        highContrast: d.highContrast,
        textScale: d.textScale,
        voiceEnabled: d.voiceEnabled,
        savedPlaceIds: d.savedPlaceIds,
        dashboardWidgets: d.dashboardWidgets,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export async function ensureAndSyncUserProfile(
  user: User,
  prefs: UserPreferences,
  existsInCloud: boolean
): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const safePrefs = sanitizeUserPreferences(prefs);
  const safeName = (user.displayName || 'Uttarakhand Explorer').trim().slice(0, 120) || 'Traveler';

  try {
    if (!existsInCloud) {
      await setDoc(ref, {
        uid: user.uid,
        displayName: safeName,
        ...safePrefs,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName: safeName,
        ...safePrefs,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserTrips(
  uid: string,
  onTrips: (trips: TripLog[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/trips`;
  const q = query(
    collection(db, 'users', uid, 'trips'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: TripLog[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const createdMs = d.createdAt?.toMillis ? d.createdAt.toMillis() : Date.now();
        const updatedMs = d.updatedAt?.toMillis ? d.updatedAt.toMillis() : createdMs;
        return {
          id: docSnap.id,
          userId: d.userId,
          title: d.title,
          originName: d.originName,
          destinationName: d.destinationName,
          distanceKm: Number(d.distanceKm) || 0,
          elevationGainMeters: Number(d.elevationGainMeters) || 0,
          durationMinutes: Number(d.durationMinutes) || 0,
          districtsVisited: Array.isArray(d.districtsVisited) ? d.districtsVisited : [],
          status: d.status === 'completed' ? 'completed' : 'active',
          notes: d.notes || '',
          createdAtMs: createdMs,
          updatedAtMs: updatedMs,
        };
      });
      onTrips(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export async function createCloudTrip(
  user: User,
  prefs: UserPreferences,
  trip: Omit<TripLog, 'userId' | 'createdAtMs' | 'updatedAtMs'>
): Promise<void> {
  const safeId = trip.id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `users/${user.uid}/trips/${safeId}`;
  try {
    // Ensure parent user doc exists before creating trip (Master Gate invariant)
    const userSnap = await getDocFromServer(doc(db, 'users', user.uid)).catch(() => null);
    if (!userSnap || !userSnap.exists()) {
      await ensureAndSyncUserProfile(user, prefs, false);
    }
    await setDoc(doc(db, 'users', user.uid, 'trips', safeId), {
      userId: user.uid,
      title: trip.title.slice(0, 160) || 'Uttarakhand Journey',
      originName: trip.originName.slice(0, 120) || 'Origin',
      destinationName: trip.destinationName.slice(0, 120) || 'Destination',
      distanceKm: Math.max(0, Math.min(20000, Math.round(trip.distanceKm * 10) / 10)),
      elevationGainMeters: Math.max(0, Math.min(50000, Math.round(trip.elevationGainMeters))),
      durationMinutes: Math.max(0, Math.min(100000, Math.round(trip.durationMinutes))),
      districtsVisited: (trip.districtsVisited.length ? trip.districtsVisited : ['Dehradun'])
        .slice(0, 13)
        .map((d) => String(d).slice(0, 60)),
      status: trip.status,
      notes: trip.notes.slice(0, 500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function completeCloudTrip(
  uid: string,
  tripId: string,
  notes: string
): Promise<void> {
  const safeId = tripId.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `users/${uid}/trips/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'trips', safeId), {
      status: 'completed',
      notes: notes.slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudTrip(uid: string, tripId: string): Promise<void> {
  const safeId = tripId.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `users/${uid}/trips/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'trips', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
