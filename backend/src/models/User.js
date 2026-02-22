const db = require('../config/db');

class User {
    static async findByUsernameOrEmail(username, email) {
        const [rows] = await db.execute(
            'SELECT * FROM users WHERE username = ? OR email = ?',
            [username, email]
        );
        return rows[0];
    }

    static async create(username, email, passwordHash, roleId = 1) {
        const [result] = await db.execute(
            'INSERT INTO users (username, email, password_hash, role_id) VALUES (?, ?, ?, ?)',
            [username, email, passwordHash, roleId]
        );
        return result.insertId;
    }
}

module.exports = User;