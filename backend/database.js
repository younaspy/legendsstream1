const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'database.sqlite');

function initDatabase() {
    const db = new sqlite3.Database(DB_PATH, (err) => {
        if (err) {
            console.error('Error opening database:', err);
        } else {
            console.log('Connected to SQLite database');
        }
    });

    // Create tables
    db.serialize(() => {
        // Orders table
        db.run(`
            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                plan TEXT NOT NULL,
                price TEXT NOT NULL,
                status TEXT DEFAULT 'new',
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                type TEXT DEFAULT 'whatsapp_click',
                notes TEXT
            )
        `);

        // Analytics table
        db.run(`
            CREATE TABLE IF NOT EXISTS analytics (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Settings table
        db.run(`
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Insert default analytics
        db.run(`
            INSERT OR IGNORE INTO analytics (key, value) 
            VALUES ('total_clicks', '0')
        `);

        // Insert default settings
        const defaultSettings = [
            ['warning_text', 'تنبيه هام:\n❌ يمنع تغيير البريد الإلكتروني أو كلمة المرور أو أي معلومات الحساب.\n❌ أي تعديل يؤدي إلى إلغاء الضمان نهائيًا.\n✅ الحساب مخصص للمشاهدة فقط.'],
            ['price_30', '9900'],
            ['price_60', '16500'],
            ['price_90', '22900'],
            ['offer_enabled', 'true']
        ];

        const insertStmt = db.prepare(`
            INSERT OR IGNORE INTO settings (key, value) 
            VALUES (?, ?)
        `);

        defaultSettings.forEach(([key, value]) => {
            insertStmt.run(key, value);
        });

        insertStmt.finalize();

        // Create indexes
        db.run('CREATE INDEX IF NOT EXISTS idx_orders_timestamp ON orders(timestamp)');
        db.run('CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status)');
        db.run('CREATE INDEX IF NOT EXISTS idx_orders_plan ON orders(plan)');
    });

    // Database cleanup function (remove old records)
    function cleanupOldRecords() {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        db.run(
            'DELETE FROM orders WHERE timestamp < ? AND status = "completed"',
            [thirtyDaysAgo.toISOString()],
            function(err) {
                if (err) {
                    console.error('Cleanup error:', err);
                } else if (this.changes > 0) {
                    console.log(`Cleaned up ${this.changes} old records`);
                }
            }
        );
    }

    // Run cleanup weekly
    setInterval(cleanupOldRecords, 7 * 24 * 60 * 60 * 1000);

    // Export database functions
    return {
        // Get all orders
        getAllOrders: (callback) => {
            db.all('SELECT * FROM orders ORDER BY timestamp DESC', callback);
        },

        // Get orders by status
        getOrdersByStatus: (status, callback) => {
            db.all('SELECT * FROM orders WHERE status = ? ORDER BY timestamp DESC', [status], callback);
        },

        // Update order status
        updateOrderStatus: (id, status, callback) => {
            db.run('UPDATE orders SET status = ? WHERE id = ?', [status, id], callback);
        },

        // Get analytics
        getAnalytics: (callback) => {
            db.all('SELECT key, value FROM analytics', callback);
        },

        // Update analytics
        incrementAnalytics: (key, callback) => {
            db.run(
                `INSERT OR REPLACE INTO analytics (key, value) 
                 VALUES (?, COALESCE((SELECT value FROM analytics WHERE key = ?), 0) + 1)`,
                [key, key],
                callback
            );
        },

        // Get settings
        getSettings: (callback) => {
            db.all('SELECT key, value FROM settings', (err, rows) => {
                if (err) return callback(err);
                const settings = {};
                rows.forEach(row => {
                    settings[row.key] = row.value;
                });
                callback(null, settings);
            });
        },

        // Update setting
        updateSetting: (key, value, callback) => {
            db.run(
                'INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)',
                [key, value],
                callback
            );
        },

        // Close database
        close: (callback) => {
            db.close(callback);
        }
    };
}

// Backup database function
function backupDatabase() {
    const backupDir = path.join(__dirname, 'backups');
    
    if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir, { recursive: true });
    }
    
    const backupPath = path.join(backupDir, `database_${Date.now()}.sqlite`);
    fs.copyFileSync(DB_PATH, backupPath);
    console.log(`Database backed up to: ${backupPath}`);
}

// Schedule daily backups
setInterval(backupDatabase, 24 * 60 * 60 * 1000);

module.exports = {
    initDatabase,
    backupDatabase
};