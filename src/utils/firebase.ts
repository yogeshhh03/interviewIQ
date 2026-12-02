import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

export function getFirebaseAuth() {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_APIKEY;
  if (!apiKey) {
    throw new Error("NEXT_PUBLIC_FIREBASE_APIKEY is not configured.");
  }

  const firebaseConfig = {
    apiKey,
    authDomain: "interviewiq-5b21d.firebaseapp.com",
    projectId: "interviewiq-5b21d",
    storageBucket: "interviewiq-5b21d.firebasestorage.app",
    messagingSenderId: "665794576248",
    appId: "1:665794576248:web:e75b707604f3f7418b928d",
  };

  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });

  return { auth, provider };
}
