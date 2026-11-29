import userModel from "../models/user.model.js";
import crypto from "crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import config from "../config/config.js";
import sessionModel from "../models/session.model.js";

async function createAuthenticatedSession(user, req, res) {
    const refreshToken = jwt.sign({ id: user._id }, config.JWT_SECRET, { expiresIn: "7d" });
    const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");
    const session = await sessionModel.create({
        user: user._id,
        refreshTokenHash,
        ip: req.ip || req.socket.remoteAddress || "unknown",
        userAgent: req.headers["user-agent"] || "unknown"
    });
    const accessToken = jwt.sign({ id: user._id, sessionId: session._id }, config.JWT_SECRET, { expiresIn: "15m" });

    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000
    });

    return accessToken;
}


export async function register(req, res) {
    try {
        const { username, email, password } = req.body;
        const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
        const normalizedUsername = typeof username === "string" ? username.trim() : "";

        if (!normalizedUsername || !normalizedEmail || !password) {
            return res.status(400).json({ message: "username, email and password are required" });
        }
        if (String(password).length < 8) {
            return res.status(400).json({ message: "Password must be at least 8 characters" });
        }

        const existingByEmail = await userModel.findOne({ email: normalizedEmail });
        if (existingByEmail?.password) {
            return res.status(409).json({ message: "Email already exists. Please log in." });
        }
        const isUsernameTaken = await userModel.findOne({ username: normalizedUsername, ...(existingByEmail ? { _id: { $ne: existingByEmail._id } } : {}) });
        if (isUsernameTaken) {
            return res.status(409).json({ message: "Username already exists" });
        }

        const user = existingByEmail || new userModel({ email: normalizedEmail });
        user.username = normalizedUsername;
        user.password = await bcrypt.hash(password, 10);
        await user.save();
        const accessToken = await createAuthenticatedSession(user, req, res);

        return res.status(existingByEmail ? 200 : 201).json({
            message: "Account created successfully",
            user: { username: user.username, email: user.email },
            accessToken
        });
    } catch (error) {
        console.error("register error:", error.message);
        if (error.code === 11000) {
            const field = Object.keys(error.keyPattern || {})[0];
            return res.status(409).json({ message: field === "username" ? "Username already exists" : "Email already exists. Please log in." });
        }
        return res.status(500).json({ message: "Something went wrong during registration" });
    }
}

export async function login(req, res) {
    try {
        const { email, password } = req.body;
        const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

        if (!normalizedEmail || !password) {
            return res.status(400).json({
                message: "email and password are required"
            })
        }

        const user = await userModel.findOne({
            email: { $regex: `^${normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" }
        })

        if (!user) {
            return res.status(401).json({
                message: "No account found for this email. Check the email or create an account."
            })
        }

        if (!user.password) {
            return res.status(401).json({ message: "Password is not set for this account. Register with an email and password." });
        }

        let isPasswordValid = false;
        try {
            isPasswordValid = await bcrypt.compare(password, user.password);
        } catch (error) {
            // Older/plain-text records cannot be checked by bcrypt; reject them clearly.
            console.error("Login password hash is invalid for account:", user._id.toString());
        }

        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Email or password is incorrect."
            })
        }

        const accessToken = await createAuthenticatedSession(user, req, res);

        return res.status(200).json({
            message: "Logged in successfully",
            user: {
                username: user.username,
                email: user.email,
            },
            accessToken,
        })
    } catch (error) {
        console.error("login error:", error);
        return res.status(500).json({
            message: "Something went wrong during login"
        })
    }
}

export async function getMe(req, res) {
    try {
        const token = req.headers.authorization?.split(" ")[ 1 ];

        if (!token) {
            return res.status(401).json({
                message: "token not found"
            })
        }

        const decoded = jwt.verify(token, config.JWT_SECRET)

        const user = await userModel.findById(decoded.id)

        if (!user) {
            return res.status(404).json({
                message: "user not found"
            })
        }

        return res.status(200).json({
            message: "user fetched successfully",
            user: {
                username: user.username,
                email: user.email,
            }
        })
    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token"
        })
    }
}

export async function refreshToken(req, res) {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.status(401).json({
                message: "Refresh token not found"
            })
        }

        const decoded = jwt.verify(refreshToken, config.JWT_SECRET)

        const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

        const session = await sessionModel.findOne({
            refreshTokenHash,
            revoked: false
        })

        if (!session) {
            return res.status(401).json({
                message: "Invalid refresh token"
            })
        }

        
        const accessToken = jwt.sign({
            id: decoded.id,
            sessionId: session._id
        }, config.JWT_SECRET,
            {
                expiresIn: "15m"
            }
        )

        const newRefreshToken = jwt.sign({
            id: decoded.id
        }, config.JWT_SECRET,
            {
                expiresIn: "7d"
            }
        )

        const newRefreshTokenHash = crypto.createHash("sha256").update(newRefreshToken).digest("hex");

        session.refreshTokenHash = newRefreshTokenHash;
        await session.save();

        res.cookie("refreshToken", newRefreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        })

        return res.status(200).json({
            message: "Access token refreshed successfully",
            accessToken
        })
    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired refresh token"
        })
    }
}

export async function logout(req, res) {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.status(400).json({
                message: "Refresh token not found"
            })
        }

        const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

        const session = await sessionModel.findOne({
            refreshTokenHash,
            revoked: false
        })

        if (!session) {
            return res.status(400).json({
                message: "Invalid refresh token"
            })
        }

        session.revoked = true;
        await session.save();

        res.clearCookie("refreshToken")

        return res.status(200).json({
            message: "Logged out successfully"
        })
    } catch (error) {
        console.error("logout error:", error);
        return res.status(500).json({
            message: "Something went wrong during logout"
        })
    }
}

export async function logoutAll(req, res) {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.status(400).json({
                message: "Refresh token not found"
            })
        }

        const decoded = jwt.verify(refreshToken, config.JWT_SECRET)

        await sessionModel.updateMany({
            user: decoded.id,
            revoked: false
        }, {
            revoked: true
        })

        res.clearCookie("refreshToken")

        return res.status(200).json({
            message: "Logged out from all devices successfully"
        })
    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired refresh token"
        })
    }
}
