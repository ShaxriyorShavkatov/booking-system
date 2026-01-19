const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
    origin: '*', // Allow all origins (you can restrict this later)
    credentials: true
}));
app.use(express.json());

// Serve frontend if you want (optional)
app.use(express.static('public'));

// API Routes (keep your existing routes as-is)
app.get('/api/bookings', (req, res) => {
    db.getAllBookings((err, bookings) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(bookings);
    });
});

app.get('/api/available-slots/:day', (req, res) => {
    const { day } = req.params;
    
    const validDays = ['Monday', 'Wednesday', 'Friday'];
    if (!validDays.includes(day)) {
        return res.status(400).json({ error: 'Invalid day selected' });
    }
    
    db.getAvailableSlots(day, (err, slots) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ day, slots });
    });
});

app.post('/api/bookings', (req, res) => {
    const { student_name, meeting_type, day, time } = req.body;
    
    if (!student_name || !meeting_type || !day || !time) {
        return res.status(400).json({ error: 'All fields are required' });
    }
    
    const validDays = ['Monday', 'Wednesday', 'Friday'];
    if (!validDays.includes(day)) {
        return res.status(400).json({ error: 'Invalid day selected' });
    }
    
    const validTypes = ['face-to-face', 'zoom'];
    if (!validTypes.includes(meeting_type)) {
        return res.status(400).json({ error: 'Invalid meeting type' });
    }
    
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(time)) {
        return res.status(400).json({ error: 'Invalid time format' });
    }
    
    const booking = { student_name, meeting_type, day, time };
    
    db.createBooking(booking, (err, newBooking) => {
        if (err) {
            if (err.message === 'Time slot already booked') {
                return res.status(409).json({ error: 'This time slot is already booked' });
            }
            res.status(500).json({ error: err.message });
            return;
        }
        res.status(201).json(newBooking);
    });
});

app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        service: 'Booking System API'
    });
});

// Render.com needs a root route
app.get('/', (req, res) => {
    res.json({
        message: 'Booking System API',
        endpoints: {
            getBookings: 'GET /api/bookings',
            getAvailableSlots: 'GET /api/available-slots/:day',
            createBooking: 'POST /api/bookings',
            health: 'GET /api/health'
        }
    });
});

// Start server
const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`API Base URL: http://localhost:${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
});

// Handle shutdown gracefully
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    server.close(() => {
        console.log('HTTP server closed');
        db.close();
    });
});

module.exports = app;