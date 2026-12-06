import { initializeApp, deleteApp } from "firebase/app";
import {
  getAuth, connectAuthEmulator, setPersistence, inMemoryPersistence,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut
} from "firebase/auth";
import { getFirestore, connectFirestoreEmulator, collection, doc, runTransaction } from "firebase/firestore";
import { auth, useFirebaseEmulators } from "../hooks/firebaseConfig";
import { writeNewFamily } from "./registrationRecords";
import { API_BASE } from "../config/api";
import { publicWorkerFetch, workerFetch } from "./workerFetch";

async function workerRegistration(path, input, isPublic = false) {
  const options = { method: "POST", headers: { "Content-Type": "application/json" } };
  if (input) options.body = JSON.stringify(input);
  let response;
  let data;
  try {
    response = await (isPublic ? publicWorkerFetch : workerFetch)(`${API_BASE}${path}`, options);
    data = await response.json();
  } catch (error) {
    if (isPublic) {
      throw new Error("The registration result could not be confirmed. Contact the person who invited you before retrying.", { cause: error });
    }
    throw error;
  }
  if (!response.ok) {
    throw new Error(typeof data?.error === "string" ? data.error : "The service could not complete the request.");
  }
  return data;
}

export async function registerInvitedFamily(input) {
  if (import.meta.env.VITE_INVITED_REGISTRATION_ENABLED !== "true") {
    throw new Error("Invited registration is not available yet.");
  }
  const data = await workerRegistration("/api/registration/register", input, true);
  if (data?.registered !== true) {
    throw new Error("The registration result could not be confirmed. Contact the person who invited you before retrying.");
  }
}

export async function createRegistrationInvitation() {
  const data = await workerRegistration("/api/registration/invitations");
  if (!data || typeof data.key !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(data.key) ||
      !Number.isSafeInteger(data.expiresAt)) {
    throw new Error("The invitation service returned an invalid response.");
  }
  return data;
}

export async function reserveChildTracker() {
  const data = await workerRegistration("/api/registration/tracker-reservations");
  if (!data || !/^[0-9a-f-]{36}$/.test(data.childId) ||
      typeof data.familyGroupId !== "string" || !data.familyGroupId) {
    throw new Error("The tracker service returned an invalid reservation.");
  }
  return data;
}

export async function registerLocalFamily({ firstName, lastName, familyName, email, password }) {
  if (!useFirebaseEmulators) {
    throw new Error("Registration is available only with the local Firebase emulators.");
  }
  const app = initializeApp(auth.app.options, `registration-${crypto.randomUUID()}`);
  const registrationAuth = getAuth(app);
  const registrationDb = getFirestore(app);
  connectAuthEmulator(registrationAuth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(registrationDb, "127.0.0.1", 8080);
  try {
    await setPersistence(registrationAuth, inMemoryPersistence);
    let credential;
    try {
      credential = await createUserWithEmailAndPassword(registrationAuth, email, password);
    } catch (error) {
      if (error.code !== "auth/email-already-in-use") throw error;
      try {
        credential = await signInWithEmailAndPassword(registrationAuth, email, password);
      } catch (signInError) {
        if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found"].includes(signInError.code)) {
          throw new Error("An account already uses this email. Sign in instead.", { cause: signInError });
        }
        throw signInError;
      }
    }

    const user = credential.user;
    const userRef = doc(registrationDb, "users", user.uid);
    const groupRef = doc(collection(registrationDb, "familyGroups"));
    const encryptionKey = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
    const createdAt = Date.now();
    await runTransaction(registrationDb, transaction => writeNewFamily(transaction, {
      userRef, groupRef, user, firstName, lastName, familyName, encryptionKey, createdAt
    }));
  } finally {
    try {
      await signOut(registrationAuth);
    } finally {
      await deleteApp(app);
    }
  }
}
