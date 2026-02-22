const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !req.user.roleId) {
            return res.status(401).json({ success: false, message: 'User not authorized' });
        }

        if (!allowedRoles.includes(req.user.roleId)) {
            return res.status(403).json({ success: false, message: 'Insufficient permissions to perform this action' });
        }

        next();
    };
};

module.exports = authorizeRoles;