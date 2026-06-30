import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, setLogLevel, enableIndexedDbPersistence } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";

// Suppress Firestore offline warnings in console
setLogLevel('silent');

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAgd3kf6H8vSiTuu-PufVUpItDCjqW9dxM",
  authDomain: "auora-project-obs-gyne.firebaseapp.com",
  projectId: "auora-project-obs-gyne",
  storageBucket: "auora-project-obs-gyne.firebasestorage.app",
  messagingSenderId: "998544505501",
  appId: "1:998544505501:web:58dc43ba8305bc29173274",
  measurementId: "G-W59M1SG451"
};

const app = initializeApp(firebaseConfig);

export const analytics = typeof window !== "undefined" ? getAnalytics(app) : null;
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const db = getFirestore(app);

enableIndexedDbPersistence(db).catch((err) => {
  if (err.code === 'failed-precondition') {
    console.warn('Persistence failed: multiple tabs open');
  } else if (err.code === 'unimplemented') {
    console.warn('Persistence not supported in this browser');
  }
});
