import { initializeApp, getApps } from "firebase/app";
import { initializeFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBokbcN5ZGBWukwrNMBK2okZ9oDcDWHPIE",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "mughal-network-bhikhi.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "mughal-network-bhikhi",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "mughal-network-bhikhi.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "826871946549",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:826871946549:web:790514473f2b940145807c"
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);

export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true
});
export const auth = getAuth(app);
export default app;