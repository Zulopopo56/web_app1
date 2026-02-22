const AuthService = require('../services/auth.service');

class AuthController {
    static async register(req, res, next) {
        try {
            const userId = await AuthService.register(req.body);
            res.status(201).json({ 
                success: true, 
                message: 'User registered successfully', 
                userId 
            });
        } catch (error) {
            if (error.message === 'USER_EXISTS') {
                return res.status(400).json({ success: false, message: 'Username or email already exists' });
            }
            next(error);
        }
    }

    static async login(req, res, next) {
        try {
            const { username, password } = req.body;
            const authData = await AuthService.login(username, password);
            
            res.status(200).json({ 
                success: true, 
                message: 'Login successful', 
                ...authData 
            });
        } catch (error) {
            if (error.message === 'INVALID_CREDENTIALS') {
                return res.status(401).json({ success: false, message: 'Invalid credentials' });
            }
            next(error);
        }
    }
}

module.exports = AuthController;