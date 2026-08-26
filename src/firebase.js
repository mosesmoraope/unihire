import { initializeApp } from "firebase/app"
import { getAuth } from "firebase/auth"
import { getFirestore } from "firebase/firestore"

const firebaseConfig = {
  apiKey: "AIzaSyBDyCD7YLL2pE4A5HcKothYMnHe8uvyT14",
  authDomain: "unihire-dff55.firebaseapp.com",
  projectId: "unihire-dff55",
  storageBucket: "unihire-dff55.firebasestorage.app",
  messagingSenderId: "195381217886",
  appId: "1:195381217886:web:1583bad77fefa292e402cf",
  measurementId: "G-FYPJJ5DR27"
}

const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)