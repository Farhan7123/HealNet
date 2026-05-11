var db;
try {
    if (typeof firebase !== 'undefined') {
        db = firebase.firestore();
    }
} catch (e) {
    console.warn("Firestore could not be initialized:", e);
}

// Signup Logic
function handleSignup(fullName, email, password, buttonElement) {
    if (!auth || firebaseConfig.apiKey === "YOUR_API_KEY_HERE" || !firebaseConfig.apiKey) {
        console.warn("Firebase not configured properly. Using mock signup for testing.");
        const originalBtnText = buttonElement.innerHTML;
        buttonElement.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Creating...';
        buttonElement.disabled = true;

        setTimeout(() => {
            alert("Account created successfully! Please log in.");
            window.location.href = 'login.html';
        }, 1500);
        return;
    }

    const originalBtnText = buttonElement.innerHTML;
    buttonElement.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Creating...';
    buttonElement.disabled = true;

    const errDiv = document.getElementById('signup-error');
    if (errDiv) errDiv.classList.add('hidden');

    auth.createUserWithEmailAndPassword(email, password)
        .then((userCredential) => {
            const user = userCredential.user;
            console.log("User created in Auth:", user.uid);

            // Attempt to save user profile to Firestore (Non-blocking)
            db.collection('users').doc(user.uid).set({
                fullName: fullName,
                email: email,
                role: 'user',
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            }).then(() => {
                console.log("User profile saved to Firestore");
            }).catch(err => {
                console.warn("Could not save to Firestore (DB might not be enabled):", err);
            });

            // Redirect immediately after Auth success, without waiting for Firestore
            alert("Account created successfully! Please log in.");
            window.location.href = 'login.html';
        })
        .catch((error) => {
            console.error("Signup error:", error);
            const errDiv = document.getElementById('signup-error');
            if (errDiv) {
                errDiv.innerText = error.message;
                errDiv.classList.remove('hidden');
            } else {
                alert(error.message);
            }
            buttonElement.innerHTML = originalBtnText;
            buttonElement.disabled = false;
        });
}

// Login Logic
function handleLogin(email, password, buttonElement) {
    if (!auth || firebaseConfig.apiKey === "YOUR_API_KEY_HERE" || !firebaseConfig.apiKey) {
        console.warn("Firebase not configured properly. Using mock login for testing.");
        const originalBtnText = buttonElement.innerHTML;
        buttonElement.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Signing in...';
        buttonElement.disabled = true;

        setTimeout(() => {
            localStorage.setItem('healnet_user', JSON.stringify({
                uid: 'mock_user_' + Date.now(),
                name: email.split('@')[0],
                email: email,
                role: 'user'
            }));
            window.location.href = 'dashboard.html';
        }, 1500);
        return;
    }

    const originalBtnText = buttonElement.innerHTML;
    buttonElement.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Signing in...';
    buttonElement.disabled = true;

    const errDiv = document.getElementById('login-error');
    if (errDiv) errDiv.classList.add('hidden');

    auth.signInWithEmailAndPassword(email, password)
        .then((userCredential) => {
            const user = userCredential.user;

            // Try to fetch profile from Firestore, but timeout after 3 seconds so it doesn't hang
            const fetchProfile = db.collection('users').doc(user.uid).get();
            const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error("Firestore timeout")), 3000));

            return Promise.race([fetchProfile, timeout])
                .then((doc) => {
                    if (doc && doc.exists) {
                        const userData = doc.data();
                        localStorage.setItem('healnet_user', JSON.stringify({
                            uid: doc.id,
                            name: userData.fullName,
                            email: userData.email,
                            role: userData.role
                        }));
                    } else {
                        throw new Error("Doc doesn't exist");
                    }
                })
                .catch((err) => {
                    console.warn("Firestore fetch failed or timed out. Proceeding with basic auth data.", err);
                    // Fallback to basic auth data
                    localStorage.setItem('healnet_user', JSON.stringify({
                        uid: user.uid,
                        name: user.email.split('@')[0],
                        email: user.email,
                        role: 'user'
                    }));
                });
        })
        .then(() => {
            window.location.href = 'dashboard.html';
        })
        .catch((error) => {
            console.error("Login error:", error);
            const errDiv = document.getElementById('login-error');
            if (errDiv) {
                // User-friendly messaging for common Firebase errors
                if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found') {
                    errDiv.innerText = "Invalid email or password.";
                } else {
                    errDiv.innerText = error.message;
                }
                errDiv.classList.remove('hidden');
            } else {
                alert(error.message);
            }
            buttonElement.innerHTML = originalBtnText;
            buttonElement.disabled = false;
        });
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const btn = document.getElementById('btn-login');
            handleLogin(email, password, btn);
        });
    }

    const signupForm = document.getElementById('signupForm');
    if (signupForm) {
        signupForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const fullName = document.getElementById('fullName').value;
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const btn = document.getElementById('btn-signup');
            handleSignup(fullName, email, password, btn);
        });
    }
});

window.togglePasswordVisibility = function(inputId, iconElement) {
    const input = document.getElementById(inputId);
    if (input.type === 'password') {
        input.type = 'text';
        iconElement.classList.remove('bi-eye-slash');
        iconElement.classList.add('bi-eye');
    } else {
        input.type = 'password';
        iconElement.classList.remove('bi-eye');
        iconElement.classList.add('bi-eye-slash');
    }
};
