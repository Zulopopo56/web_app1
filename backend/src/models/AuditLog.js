const db = require('../config/db');

class AuditLog {
    static async logAction(action, userId, details) {
        const [result] = await db.execute(
            'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
            [action, userId, JSON.stringify(details)]
        );
        return result.insertId;
    }
}

module.exports = AuditLog;