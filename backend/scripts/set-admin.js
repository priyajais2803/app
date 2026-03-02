// Quick one-time script: promote admin@lms.com to admin role
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.join(__dirname, 'data', 'lms.sqlite'));

db.run(
    'UPDATE users SET role = ? WHERE email = ?',
    ['admin', 'admin@lms.com'],
    function (err) {
        if (err) {
            console.error('Error:', err.message);
        } else {
            console.log('Updated rows:', this.changes, '— admin@lms.com is now role=admin');
        }
        db.close(() => process.exit(0));
    }
);
