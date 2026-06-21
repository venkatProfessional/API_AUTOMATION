"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
const PORT = process.env.PORT || 3000;
// Simple in-memory user database
const userDatabase = {
    user1: 'Old@123',
    user2: 'Old@456',
};
// Health Check for Playwright startup verification
app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'OK', uptime: process.uptime() });
});
// Login API
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    if (username === undefined || password === undefined) {
        return res.status(400).json({ error: 'Missing required fields: username and password are required.' });
    }
    if (username === '' || password === '') {
        return res.status(400).json({ error: 'Username and password cannot be empty.' });
    }
    const storedPassword = userDatabase[username];
    if (!storedPassword) {
        return res.status(404).json({ error: 'User not found.' });
    }
    if (storedPassword !== password) {
        return res.status(401).json({ error: 'Invalid credentials.' });
    }
    // Generate mock JWT-like tokens
    const accessToken = `mock-access-token-for-${username}-${Date.now()}`;
    const refreshToken = `mock-refresh-token-for-${username}-${Date.now()}`;
    return res.status(200).json({
        accessToken,
        refreshToken,
        expiresIn: 3600
    });
});
// Change Password API
app.post('/api/change-password', (req, res) => {
    const authHeader = req.headers.authorization;
    // 1. Validate Token / Authorization Header
    if (!authHeader) {
        return res.status(401).json({ error: 'No token provided.' });
    }
    if (!authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Malformed token format. Must be Bearer <token>' });
    }
    const token = authHeader.split(' ')[1];
    if (token === 'expired-token') {
        return res.status(401).json({ error: 'Token has expired.' });
    }
    if (token === 'invalid-token' || !token.startsWith('mock-access-token-for-')) {
        return res.status(401).json({ error: 'Unauthorized token.' });
    }
    // Extract username from mock token: mock-access-token-for-<username>-<timestamp>
    const tokenParts = token.split('-');
    const username = tokenParts[4]; // index 4 will contain the username
    const storedPassword = userDatabase[username];
    if (!storedPassword) {
        return res.status(404).json({ error: 'User session invalid.' });
    }
    // 2. Validate payload
    const { oldPassword, newPassword, confirmPassword } = req.body;
    if (oldPassword === undefined || newPassword === undefined || confirmPassword === undefined) {
        return res.status(400).json({ error: 'Missing required fields: oldPassword, newPassword, and confirmPassword are required.' });
    }
    if (oldPassword === '' || newPassword === '' || confirmPassword === '') {
        return res.status(400).json({ error: 'Passwords cannot be empty.' });
    }
    // Verify old password
    if (oldPassword !== storedPassword) {
        return res.status(400).json({ error: 'Incorrect current password.' });
    }
    // Verify new password matches confirm password
    if (newPassword !== confirmPassword) {
        return res.status(400).json({ error: 'New password and confirm password do not match.' });
    }
    // Password Policy check (at least 6 characters, must contain at least one digit and one special character)
    const hasDigit = /\d/.test(newPassword);
    const hasSpecial = /[@#!$%^&*]/.test(newPassword);
    if (newPassword.length < 6 || !hasDigit || !hasSpecial) {
        return res.status(400).json({
            error: 'Password policy violation: Must be at least 6 characters and contain a number and special character.'
        });
    }
    // 3. Update password
    userDatabase[username] = newPassword;
    return res.status(200).json({
        message: 'Password changed successfully.'
    });
});
app.listen(PORT, () => {
    console.log(`Mock auth server listening on port ${PORT}`);
});
