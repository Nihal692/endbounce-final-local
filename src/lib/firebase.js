import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
    apiKey: "AIzaSyBDHMvAIKoRsAHNaxq3muQlpCZpO2dahPE",  
    authDomain: "email-verifier-70793.firebaseapp.com",
    projectId: "email-verifier-70793",
    storageBucket: "email-verifier-70793.firebasestorage.app",
    messagingSenderId: "687938494735",
    appId: "1:687938494735:web:1b43b06bc8c2de603e5e7a",
    measurementId: "G-P4YN70B8JW"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

export { auth };