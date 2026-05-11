// Firebase Configuration
// REPLACE THESE VALUES with your actual Firebase project configuration
const firebaseConfig = {
    apiKey: "AIzaSyBRguwtoJIdAetf3foObhWfBUNtqIMYHTM",
    authDomain: "healnet-74251.firebaseapp.com",
    projectId: "healnet-74251",
    storageBucket: "healnet-74251.firebasestorage.app",
    messagingSenderId: "927152810398",
    appId: "1:927152810398:web:f0c99cc02caa5471a4ce8f",
    measurementId: "G-F44GY0EM20"
};

// Initialize Firebase only if the config is valid
let app;
let auth;

try {
    if (firebaseConfig.apiKey !== "YOUR_API_KEY_HERE") {
        app = firebase.initializeApp(firebaseConfig);
        auth = firebase.auth();
        auth.useDeviceLanguage(); // Set language to user's device default
        console.log("Firebase initialized successfully.");
    } else {
        console.warn("Firebase config is missing. Authentication will not work until you add your API keys.");
    }
} catch (error) {
    console.error("Firebase initialization error:", error);
}
