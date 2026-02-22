const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

class AuthService {
    static async register(userData) {
        const { username, email, password, roleId } = userData;
        const existingUser = await User.findByUsernameOrEmail(username, email);
        if (existingUser) {
            throw new Error('USER_EXISTS'); 
        }
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);
        const newUserId = await User.create(username, email, passwordHash, roleId || 1);
        return newUserId;
    }

    static async login(username, password) {
        const user = await User.findByUsernameOrEmail(username, username);
        if (!user) {
            throw new Error('INVALID_CREDENTIALS');
        }
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            throw new Error('INVALID_CREDENTIALS');
        }
        const token = jwt.sign(
            { userId: user.id, roleId: user.role_id },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        return { token, roleId: user.role_id, userId: user.id };
    }
}

module.exports = AuthService;