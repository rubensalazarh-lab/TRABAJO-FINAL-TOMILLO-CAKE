
import {
  initializeApp,
  applicationDefault,
  getApps,
  getApp,
} from "firebase-admin/app";

import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import process from "node:process";

const projectId = process.env.FIREBASE_PROJECT_ID;

const serviceAccountId =
  process.env.FIREBASE_SERVICE_ACCOUNT_ID;

if (!projectId) {
  throw new Error("FIREBASE_PROJECT_ID no configurado.");
}

if (!serviceAccountId) {
  throw new Error(
    "FIREBASE_SERVICE_ACCOUNT_ID no configurado."
  );
}

const app = getApps().length
  ? getApp()
  : initializeApp({
      credential: applicationDefault(),
      projectId,
      serviceAccountId,
    });

const adminAuth = getAuth(app);
const db = getFirestore(app);

export { adminAuth, db };