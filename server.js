// server.js - Simple Node.js backend for authentication
const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 3000;
const JWT_SECRET = 'taskflow-secret-key-change-in-production';

app.use(cors());
app.use(express.json());

const DB_PATH = path.join(__dirname, 'database', 'users.json');

// Initialize database
async function initDB() {
    try {
        await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
        try {
            await fs.access(DB_PATH);
        } catch {
            await fs.writeFile(DB_PATH, JSON.stringify({ users: [] }));
        }
    } catch (error) {
        console.error('Database initialization error:', error);
    }
}

// Read database
async function readDB() {
    try {
        const data = await fs.readFile(DB_PATH, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return { users: [] };
    }
}

// Write to database
async function writeDB(data) {
    await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2));
}

// Signup endpoint
app.post('/api/signup', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        
        if (!name || !email || !password) {
            return res.status(400).json({ 
                success: false, 
                message: 'All fields are required' 
            });
        }

        const db = await readDB();
        const existingUser = db.users.find(user => user.email === email);
        
        if (existingUser) {
            return res.status(400).json({ 
                success: false, 
                message: 'Email already registered' 
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = {
            id: Date.now(),
            name,
            email,
            password: hashedPassword,
            createdAt: new Date().toISOString()
        };

        db.users.push(newUser);
        await writeDB(db);

        const token = jwt.sign({ userId: newUser.id, email: newUser.email }, JWT_SECRET);
        
        res.json({
            success: true,
            message: 'User created successfully',
            user: {
                name: newUser.name,
                email: newUser.email
            },
            token
        });
    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Server error' 
        });
    }
});

// Login endpoint
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        if (!email || !password) {
            return res.status(400).json({ 
                success: false, 
                message: 'Email and password are required' 
            });
        }

        const db = await readDB();
        const user = db.users.find(u => u.email === email);
        
        if (!user) {
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid credentials' 
            });
        }

        const validPassword = await bcrypt.compare(password, user.password);
        
        if (!validPassword) {
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid credentials' 
            });
        }

        const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET);
        
        res.json({
            success: true,
            message: 'Login successful',
            user: {
                name: user.name,
                email: user.email
            },
            token
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Server error' 
        });
    }
});

// Verify token endpoint
app.post('/api/verify', async (req, res) => {
    try {
        const { token } = req.body;
        
        if (!token) {
            return res.status(401).json({ 
                success: false, 
                message: 'No token provided' 
            });
        }

        const decoded = jwt.verify(token, JWT_SECRET);
        
        res.json({
            success: true,
            user: decoded
        });
    } catch (error) {
        res.status(401).json({ 
            success: false, 
            message: 'Invalid token' 
        });
    }
});

// Serve static files
app.use(express.static(__dirname));

// Start server
app.listen(PORT, async () => {
    await initDB();
    console.log(`Server running on http://localhost:${PORT}`);
    
    // Create a demo user if none exists
    const db = await readDB();
    if (db.users.length === 0) {
        const demoUser = {
            id: 1,
            name: 'Demo User',
            email: 'demo@taskflow.com',
            password: await bcrypt.hash('demo123', 10),
            createdAt: new Date().toISOString()
        };
        db.users.push(demoUser);
        await writeDB(db);
        console.log('Demo user created: demo@taskflow.com / demo123');
    }
});