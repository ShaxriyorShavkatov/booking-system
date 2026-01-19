const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Create database connection
const db = new sqlite3.Database(path.join(__dirname, 'bookings.db'));

// Initialize database
db.serialize(() => {
    // Drop tables if they exist (for development)
    db.run('DROP TABLE IF EXISTS bookings');
    db.run('DROP TABLE IF EXISTS available_slots');

    // Create bookings table
    db.run(`
        CREATE TABLE bookings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_name TEXT NOT NULL,
            meeting_type TEXT NOT NULL CHECK(meeting_type IN ('face-to-face', 'zoom')),
            day TEXT NOT NULL,
            time TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(day, time)
        )
    `);

    console.log('Database tables created successfully!');

    // Create sample available slots for the next week
    const days = ['Monday', 'Wednesday', 'Friday'];
    const startTime = 5 * 60; // 5:00 AM in minutes
    const endTime = 7.5 * 60; // 7:30 AM in minutes
    const slotDuration = 15;

    // Generate slots for next 2 weeks
    for (let week = 0; week < 2; week++) {
        days.forEach(day => {
            for (let time = startTime; time < endTime; time += slotDuration) {
                const hours = Math.floor(time / 60);
                const minutes = time % 60;
                const timeStr = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
                
                // Note: We don't pre-insert slots, we generate them dynamically
                // based on existing bookings
            }
        });
    }

    console.log('Database initialized!');
});

db.close();