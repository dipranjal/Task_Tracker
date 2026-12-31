// auth.js - Authentication logic for landing page
document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements
    const authModal = document.getElementById('authModal');
    const loginBtn = document.getElementById('loginBtn');
    const signupBtn = document.getElementById('signupBtn');
    const heroSignup = document.getElementById('heroSignup');
    const closeModal = document.getElementById('closeModal');
    const authTabs = document.querySelectorAll('.auth-tab');
    const authForms = document.querySelectorAll('.auth-form');
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    const loginMessage = document.getElementById('loginMessage');
    const signupMessage = document.getElementById('signupMessage');
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const navLinks = document.querySelector('.nav-links');

    // Toggle mobile menu
    mobileMenuBtn.addEventListener('click', function() {
        navLinks.classList.toggle('active');
    });

    // Close mobile menu when clicking outside
    document.addEventListener('click', function(e) {
        if (!mobileMenuBtn.contains(e.target) && !navLinks.contains(e.target)) {
            navLinks.classList.remove('active');
        }
    });

    // Open auth modal
    function openAuthModal(tab = 'login') {
        authModal.classList.add('active');
        switchTab(tab);
    }

    // Close auth modal
    function closeAuthModal() {
        authModal.classList.remove('active');
        resetForms();
    }

    // Switch between login and signup tabs
    function switchTab(tab) {
        authTabs.forEach(t => {
            t.classList.remove('active');
            if (t.dataset.tab === tab) {
                t.classList.add('active');
            }
        });

        authForms.forEach(form => {
            form.classList.remove('active');
            if (form.id === `${tab}Form`) {
                form.classList.add('active');
            }
        });
    }

    // Reset form messages
    function resetForms() {
        loginMessage.style.display = 'none';
        loginMessage.textContent = '';
        loginMessage.className = 'auth-message';
        
        signupMessage.style.display = 'none';
        signupMessage.textContent = '';
        signupMessage.className = 'auth-message';
        
        loginForm.reset();
        signupForm.reset();
    }

    // Show message in forms
    function showMessage(element, message, type) {
        element.textContent = message;
        element.className = `auth-message ${type}`;
        element.style.display = 'block';
    }

    // Event Listeners
    loginBtn.addEventListener('click', () => openAuthModal('login'));
    signupBtn.addEventListener('click', () => openAuthModal('signup'));
    heroSignup.addEventListener('click', () => openAuthModal('signup'));
    
    closeModal.addEventListener('click', closeAuthModal);
    
    authTabs.forEach(tab => {
        tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });

    // Close modal when clicking outside
    authModal.addEventListener('click', function(e) {
        if (e.target === authModal) {
            closeAuthModal();
        }
    });

    // Login Form Submission
    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const email = document.getElementById('loginEmail').value.trim();
        const password = document.getElementById('loginPassword').value.trim();

        if (!email || !password) {
            showMessage(loginMessage, 'Please fill in all fields', 'error');
            return;
        }

        try {
            const response = await fetch('http://localhost:3000/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (data.success) {
                showMessage(loginMessage, 'Login successful!', 'success');
                
                // Store user session
                localStorage.setItem('user', JSON.stringify({
                    name: data.user.name,
                    email: data.user.email,
                    token: data.token
                }));
                
                // Redirect to app after 1.5 seconds
                setTimeout(() => {
                    window.location.href = 'app.html';
                }, 1500);
            } else {
                showMessage(loginMessage, data.message || 'Invalid credentials', 'error');
            }
        } catch (error) {
            console.error('Login error:', error);
            showMessage(loginMessage, 'Server error. Please try again later.', 'error');
        }
    });

    // Signup Form Submission
    signupForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const name = document.getElementById('signupName').value.trim();
        const email = document.getElementById('signupEmail').value.trim();
        const password = document.getElementById('signupPassword').value.trim();
        const confirmPassword = document.getElementById('confirmPassword').value.trim();

        if (!name || !email || !password || !confirmPassword) {
            showMessage(signupMessage, 'Please fill in all fields', 'error');
            return;
        }

        if (password !== confirmPassword) {
            showMessage(signupMessage, 'Passwords do not match', 'error');
            return;
        }

        if (password.length < 6) {
            showMessage(signupMessage, 'Password must be at least 6 characters', 'error');
            return;
        }

        try {
            const response = await fetch('http://localhost:3000/api/signup', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ name, email, password })
            });

            const data = await response.json();

            if (data.success) {
                showMessage(signupMessage, 'Account created successfully!', 'success');
                
                // Auto login after successful signup
                setTimeout(() => {
                    loginForm.querySelector('#loginEmail').value = email;
                    loginForm.querySelector('#loginPassword').value = password;
                    loginForm.dispatchEvent(new Event('submit'));
                }, 1500);
            } else {
                showMessage(signupMessage, data.message || 'Signup failed', 'error');
            }
        } catch (error) {
            console.error('Signup error:', error);
            showMessage(signupMessage, 'Server error. Please try again later.', 'error');
        }
    });

    // Initialize with demo credentials for testing
    window.demoLogin = function() {
        document.getElementById('loginEmail').value = 'demo@taskflow.com';
        document.getElementById('loginPassword').value = 'demo123';
        loginForm.dispatchEvent(new Event('submit'));
    };
});