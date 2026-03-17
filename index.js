const verifyToken = require('./auth');
const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());

const JWT_SECRET = 'my_super_secret_key_123'; // Μπορείς να το αλλάξεις

// 1. Σύνδεση με τη MariaDB (XAMPP)
const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '', // Το XAMPP συνήθως δεν έχει password
    database: 'restaurants' 
});

// 2. Middleware για έλεγχο JWT (AUTH)
const verifyToken = (req, res, next) => {
    const token = req.header('Authorization')?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Access Denied' });

    try {
        const verified = jwt.verify(token, JWT_SECRET);
        req.user = verified;
        next();
    } catch (err) {
        res.status(400).json({ error: 'Invalid Token' });
    }
};

// --- ROUTES ---

// Εγγραφή Χρήστη
app.post('/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);
        await db.query("INSERT INTO users (name, email, password) VALUES (?, ?, ?)", [name, email, hashedPassword]);
        res.status(201).json({ message: "User Registered Successfully" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Login - Επιστρέφει Token
app.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [email]);
        
        if (rows.length === 0) return res.status(404).json({ error: "User not found" });

        const validPass = await bcrypt.compare(password, rows[0].password);
        if (!validPass) return res.status(400).json({ error: "Invalid password" });

        const token = jwt.sign({ id: rows[0].user_id }, JWT_SECRET, { expiresIn: '1h' });
        res.json({ token, user: { name: rows[0].name, email: rows[0].email } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Λήψη όλων των εστιατορίων (GET /restaurants)
app.get('/restaurants', async (req, res) => {
    try {
        const [rows] = await db.query("SELECT * FROM restaurants");
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Δημιουργία εστιατορίου (POST /restaurants - Απαιτεί AUTH)
app.post('/restaurants', verifyToken, async (req, res) => {
    try {
        const { name, location, description } = req.body;
        const [result] = await db.query("INSERT INTO restaurants (name, location, description) VALUES (?, ?, ?)", [name, location, description]);
        res.status(201).json({ id: result.insertId, message: "Restaurant created" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Εκκίνηση Server
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});

// Λήψη συγκεκριμένου εστιατορίου (GET /restaurant/:id)
app.get('/restaurant/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const [rows] = await db.query("SELECT * FROM restaurants WHERE restaurant_id = ?", [id]);
        
        if (rows.length === 0) return res.status(404).json({ error: "Restaurant not found" });
        
        res.status(200).json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// Ενημέρωση εστιατορίου (PUT /restaurant/:id)
app.put('/restaurant/:id', verifyToken, async (req, res) => {
    try {
        const urlId = req.params.id;
        const { id, name, location, description } = req.body;

        // Έλεγχος αν το id του URL συμφωνεί με το id του Body
        if (urlId != id) {
            return res.status(400).json({ error: "ID mismatch" });
        }

        const [result] = await db.query(
            "UPDATE restaurants SET name = ?, location = ?, description = ? WHERE restaurant_id = ?",
            [name, location, description, id]
        );

        if (result.affectedRows === 0) return res.status(404).json({ error: "Restaurant not found" });

        res.status(200).json({ message: "Restaurant updated successfully", updatedId: id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// Διαγραφή εστιατορίου (DELETE /restaurant/:id)
app.delete('/restaurant/:id', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;

        const [result] = await db.query("DELETE FROM restaurants WHERE restaurant_id = ?", [id]);

        if (result.affectedRows === 0) return res.status(404).json({ error: "Restaurant not found" });

        res.status(200).json({ message: "Restaurant deleted successfully", deletedId: id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});