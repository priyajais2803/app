require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const { globalLimiter } = require('./middleware/rateLimiter');
const errorHandler = require('./middleware/errorHandler');
const { sequelize } = require('./models');

// ─── Import routes ───────────────────────────────────────────────────────────
const authRoutes = require('./auth/auth.routes');
const userRoutes = require('./users/user.routes');
const courseRoutes = require('./courses/course.routes');
const lessonRoutes = require('./lessons/lesson.routes');
const purchaseRoutes = require('./purchases/purchase.routes');
const adminRoutes = require('./admin/admin.routes');

const app = express();

// ─── Global middleware ────────────────────────────────────────────────────────
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }, // allow Flutter to load uploads
}));
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(globalLimiter);

// ─── Serve uploaded files statically ────────────────────────────────────────
// Flutter can stream videos/PDFs directly from:  http://<host>:5000/uploads/<filename>
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        database: 'SQLite (local)',
        storage: 'Local disk (/uploads)',
        timestamp: new Date().toISOString(),
    });
});

// ─── API routes ───────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api', lessonRoutes);
app.use('/api', purchaseRoutes);
app.use('/api/admin', adminRoutes);

// ─── 404 ─────────────────────────────────────────────────────────────────────
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found.' });
});

// ─── Global error handler ────────────────────────────────────────────────────
app.use(errorHandler);

// ─── Start server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await sequelize.authenticate();
        console.log('✅ SQLite database connected');

        // auto-create / migrate tables on every start (safe for dev)
        await sequelize.sync({ alter: true });
        console.log('✅ Database tables synced');

        // ── Auto-seed default admin on first boot ─────────────────
        const { User } = require('./models');
        const bcrypt = require('bcryptjs');
        const [admin, created] = await User.findOrCreate({
            where: { email: 'admin@lms.com' },
            defaults: {
                name: 'Admin',
                email: 'admin@lms.com',
                password_hash: await bcrypt.hash('Admin@123', 10),
                role: 'admin',
            },
        });
        if (created) {
            console.log('✅ Default admin created  →  admin@lms.com / Admin@123');
        } else if (admin.role !== 'admin') {
            await admin.update({ role: 'admin' });
            console.log('✅ Existing user promoted to admin →', admin.email);
        } else {
            console.log('✅ Admin account ready    →  admin@lms.com / Admin@123');
        }

        app.listen(PORT, '0.0.0.0', () => {
            console.log('');
            console.log('╔══════════════════════════════════════════════════╗');
            console.log('║         LMS Backend — All Modules Running        ║');
            console.log('╠══════════════════════════════════════════════════╣');
            console.log(`║  API   →  http://localhost:${PORT}/api            ║`);
            console.log(`║  Files →  http://localhost:${PORT}/uploads/       ║`);
            console.log(`║  DB    →  data/lms.sqlite  (local file)          ║`);
            console.log('╚══════════════════════════════════════════════════╝');
            console.log('');
        });
    } catch (error) {
        console.error('❌ Failed to start server:', error.message);
        process.exit(1);
    }
};

startServer();

module.exports = app;
