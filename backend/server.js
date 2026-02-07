const express = require('express');
const path = require('path');
const fs = require('fs');
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));
app.use(express.static(path.join(__dirname, '../admin')));

// Database
let db;
try {
    const dbModule = require('./database.js');
    db = dbModule.initDatabase();
} catch (err) {
    console.error('Database initialization error:', err);
    process.exit(1);
}

// Authentication middleware
const authenticateAdmin = (req, res, next) => {
    const token = req.headers.authorization;
    const adminToken = process.env.ADMIN_TOKEN || 'legendsadmin2023';
    
    if (token === `Bearer ${adminToken}`) {
        next();
    } else {
        res.status(401).json({ error: 'Unauthorized' });
    }
};

// API Routes

// Record order/click
app.post('/api/order', (req, res) => {
    try {
        const { plan, price, timestamp, type } = req.body;
        
        const stmt = db.prepare(`
            INSERT INTO orders (plan, price, status, timestamp, type) 
            VALUES (?, ?, 'new', ?, ?)
        `);
        
        stmt.run(plan, price, timestamp || new Date().toISOString(), type || 'whatsapp_click');
        stmt.finalize();
        
        // Update analytics
        const updateStmt = db.prepare(`
            INSERT OR REPLACE INTO analytics (key, value) 
            VALUES (?, COALESCE((SELECT value FROM analytics WHERE key = ?), 0) + 1)
        `);
        
        updateStmt.run('total_clicks', 'total_clicks');
        
        if (plan) {
            const planKey = `plan_${plan.replace(/[^a-zA-Z0-9]/g, '_')}`;
            updateStmt.run(planKey, planKey);
        }
        
        updateStmt.finalize();
        
        res.json({ success: true });
    } catch (error) {
        console.error('Order error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get orders (admin only)
app.get('/api/orders', authenticateAdmin, (req, res) => {
    try {
        const { limit = 50, status } = req.query;
        
        let query = 'SELECT * FROM orders ORDER BY timestamp DESC LIMIT ?';
        const params = [parseInt(limit)];
        
        if (status) {
            query = 'SELECT * FROM orders WHERE status = ? ORDER BY timestamp DESC LIMIT ?';
            params.unshift(status);
        }
        
        const stmt = db.prepare(query);
        const orders = stmt.all(...params);
        stmt.finalize();
        
        res.json(orders);
    } catch (error) {
        console.error('Get orders error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update order status (admin only)
app.put('/api/orders/:id', authenticateAdmin, (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        
        const validStatuses = ['new', 'contacted', 'completed'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }
        
        const stmt = db.prepare('UPDATE orders SET status = ? WHERE id = ?');
        const result = stmt.run(status, id);
        stmt.finalize();
        
        if (result.changes === 0) {
            return res.status(404).json({ error: 'Order not found' });
        }
        
        res.json({ success: true });
    } catch (error) {
        console.error('Update order error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get analytics (admin only)
app.get('/api/analytics', authenticateAdmin, (req, res) => {
    try {
        // Get total stats
        const totalStmt = db.prepare('SELECT key, value FROM analytics');
        const analyticsData = totalStmt.all();
        totalStmt.finalize();
        
        // Get plan distribution
        const planStmt = db.prepare(`
            SELECT plan, COUNT(*) as count, 
                   SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
                   SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) as new
            FROM orders 
            WHERE type = 'whatsapp_click'
            GROUP BY plan
        `);
        const planStats = planStmt.all();
        planStmt.finalize();
        
        // Get hourly distribution
        const hourStmt = db.prepare(`
            SELECT strftime('%H', timestamp) as hour, COUNT(*) as count
            FROM orders 
            GROUP BY strftime('%H', timestamp)
            ORDER BY hour
        `);
        const hourStats = hourStmt.all();
        hourStmt.finalize();
        
        // Get recent orders
        const recentStmt = db.prepare(`
            SELECT * FROM orders 
            ORDER BY timestamp DESC 
            LIMIT 10
        `);
        const recentOrders = recentStmt.all();
        recentStmt.finalize();
        
        res.json({
            analytics: analyticsData.reduce((acc, row) => {
                acc[row.key] = row.value;
                return acc;
            }, {}),
            planStats,
            hourStats,
            recentOrders
        });
    } catch (error) {
        console.error('Analytics error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update settings (admin only)
app.put('/api/settings', authenticateAdmin, (req, res) => {
    try {
        const { key, value } = req.body;
        
        const validSettings = ['warning_text', 'price_30', 'price_60', 'price_90', 'offer_enabled'];
        if (!validSettings.includes(key)) {
            return res.status(400).json({ error: 'Invalid setting key' });
        }
        
        const stmt = db.prepare(`
            INSERT OR REPLACE INTO settings (key, value) 
            VALUES (?, ?)
        `);
        
        stmt.run(key, value);
        stmt.finalize();
        
        res.json({ success: true });
    } catch (error) {
        console.error('Update settings error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get settings
app.get('/api/settings', (req, res) => {
    try {
        const stmt = db.prepare('SELECT key, value FROM settings');
        const settings = stmt.all();
        stmt.finalize();
        
        const settingsObj = settings.reduce((acc, row) => {
            acc[row.key] = row.value;
            return acc;
        }, {});
        
        // Default values
        const defaultSettings = {
            warning_text: 'تنبيه هام:\n❌ يمنع تغيير البريد الإلكتروني أو كلمة المرور أو أي معلومات الحساب.\n❌ أي تعديل يؤدي إلى إلغاء الضمان نهائيًا.\n✅ الحساب مخصص للمشاهدة فقط.',
            price_30: '9900',
            price_60: '16500',
            price_90: '22900',
            offer_enabled: 'true'
        };
        
        res.json({ ...defaultSettings, ...settingsObj });
    } catch (error) {
        console.error('Get settings error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Admin login
app.post('/api/admin/login', (req, res) => {
    try {
        const { password } = req.body;
        const adminPassword = process.env.ADMIN_PASSWORD || 'legends2023';
        
        if (password === adminPassword) {
            const token = process.env.ADMIN_TOKEN || 'legendsadmin2023';
            res.json({ 
                success: true, 
                token,
                message: 'Login successful'
            });
        } else {
            res.status(401).json({ 
                success: false, 
                error: 'Invalid password' 
            });
        }
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Serve admin dashboard
app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, '../admin/dashboard.html'));
});

// Serve frontend
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Error handling
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Frontend: http://localhost:${PORT}`);
    console.log(`Admin: http://localhost:${PORT}/admin`);
    console.log(`Admin password: ${process.env.ADMIN_PASSWORD || 'legends2023'}`);
});