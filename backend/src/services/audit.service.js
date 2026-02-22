const AuditLog = require('../models/AuditLog');

class AuditService {
    static async log(action, userId, details = {}) {
        try {
            await AuditLog.logAction(action, userId, details);
        } catch (error) {
            console.error('Error logging audit action:', error);
        }
    }
}

module.exports = AuditService;