import userModel from "../models/user.model.js";
import crypto from "crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import config from "../config/config.js";
import sessionModel from "../models/session.model.js";
import { sendEmail } from "../services/email.service.js";
import { generateOtp, getOtpHtml } from "../utils/utils.js";
import otpModel from "../models/otp.model.js";


export async function register(req, res) {
    try {
        const { username, email } = req.body;
        const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

        if (!username || !normalizedEmail) {
            return res.status(400).json({
                message: "username and email are required"
            })
        }

        const existingByEmail = await userModel.findOne({ email: normalizedEmail });
        if (existingByEmail) {
            if (existingByEmail.verified || existingByEmail.password) {
                return res.status(409).json({ message: "Email already exists. Please log in." });
            }
            if (existingByEmail.username !== username.trim()) {
                return res.status(409).json({ message: "This email has a pending registration with a different username." });
            }

            const otp = generateOtp();
            const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
            await otpModel.deleteMany({ user: existingByEmail._id });
            await otpModel.create({ email: normalizedEmail, user: existingByEmail._id, otpHash });
            await sendEmail(normalizedEmail, "OTP Verification", `Your OTP code is ${otp}`, getOtpHtml(otp));
            return res.status(200).json({ message: "Pending registration found. A new verification code was sent." });
        }

        const isUsernameTaken = await userModel.findOne({ username: username.trim() });
        if (isUsernameTaken) {
            return res.status(409).json({
                message: "Username already exists"
            })
        }

        const user = new userModel({ username: username.trim(), email: normalizedEmail });

        const otp = generateOtp();
        const html = getOtpHtml(otp);

        const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
        await otpModel.create({
            email: normalizedEmail,
            user: user._id,
            otpHash
        })

        await sendEmail(normalizedEmail, "OTP Verification", `Your OTP code is ${otp}`, html)

        await user.save();

        return res.status(201).json({
            message: "Verification code sent",
            user: {
                username: user.username,
                email: user.email,
                verified: user.verified
            },
        })
    } catch (error) {
        console.error("register error:", error.message);
        return res.status(500).json({
            message: error.message || "Something went wrong during registration"
        })
    }
}

export async function resendVerificationEmail(req, res) {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ message: "email is required" });

        const user = await userModel.findOne({ email });
        if (!user) return res.status(404).json({ message: "Account not found" });
        if (user.verified) return res.status(400).json({ message: "Email is already verified" });

        const otp = generateOtp();
        const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
        await otpModel.deleteMany({ user: user._id });
        await otpModel.create({ email, user: user._id, otpHash });
        await sendEmail(email, "OTP Verification", `Your OTP code is ${otp}`, getOtpHtml(otp));

        return res.status(200).json({ message: "Verification code sent" });
    } catch (error) {
        console.error("resend verification email error:", error.message);
        return res.status(500).json({ message: error.message || "Could not send verification email" });
    }
}

export async function requestPasswordSetup(req, res) {
    try {
        const normalizedEmail = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
        if (!normalizedEmail) return res.status(400).json({ message: "email is required" });

        const user = await userModel.findOne({ email: normalizedEmail });
        if (!user) return res.status(404).json({ message: "Account not found" });
        if (!user.verified) return res.status(400).json({ message: "Verify your email first" });
        if (user.password) return res.status(409).json({ message: "Password is already set. Log in or use password reset." });

        const otp = generateOtp();
        const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
        await otpModel.deleteMany({ user: user._id });
        await otpModel.create({ email: normalizedEmail, user: user._id, otpHash });
        await sendEmail(normalizedEmail, "Complete account setup", `Your verification code is ${otp}`, getOtpHtml(otp));
        return res.status(200).json({ message: "Verification code sent" });
    } catch (error) {
        console.error("requestPasswordSetup error:", error.message);
        return res.status(500).json({ message: "Could not send verification code" });
    }
}

export async function completePasswordSetup(req, res) {
    try {
        const normalizedEmail = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
        const { otp, password } = req.body;
        if (!normalizedEmail || !otp || !password) {
            return res.status(400).json({ message: "email, otp and password are required" });
        }
        if (String(password).length < 8) {
            return res.status(400).json({ message: "Password must be at least 8 characters" });
        }

        const otpHash = crypto.createHash("sha256").update(String(otp)).digest("hex");
        const otpDoc = await otpModel.findOne({ email: normalizedEmail, otpHash });
        if (!otpDoc) return res.status(400).json({ message: "Invalid or expired verification code" });

        const user = await userModel.findOne({ _id: otpDoc.user, email: normalizedEmail, verified: true });
        if (!user) return res.status(404).json({ message: "Account not found or email not verified" });
        if (user.password) return res.status(409).json({ message: "Password is already set. Log in or use password reset." });

        user.password = await bcrypt.hash(password, 10);
        await user.save();
        await otpModel.deleteMany({ user: user._id });
        return res.status(200).json({ message: "Password set successfully" });
    } catch (error) {
        console.error("completePasswordSetup error:", error);
        return res.status(500).json({ message: "Could not set password" });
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

        if (!user.verified) {
            return res.status(401).json({
                message: "Email not verified"
            })
        }

        // Accounts created before password setup was added may not have a password yet.
        if (!user.password) {
            return res.status(401).json({
                message: "Password is not set for this verified account. Use the secure password setup option below to receive an email code and create one."
            })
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
                message: "Password does not match this email. If you recently changed registration steps, finish account setup or use the password you set there."
            })
        }

        const refreshToken = jwt.sign({
            id: user._id
        }, config.JWT_SECRET,
            {
                expiresIn: "7d"
            }
        )

        const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

        const session = await sessionModel.create({
            user: user._id,
            refreshTokenHash,
            ip: req.ip || req.socket.remoteAddress || "unknown",
            userAgent: req.headers[ "user-agent" ] || "unknown"
        })

        const accessToken = jwt.sign({
            id: user._id,
            sessionId: session._id
        }, config.JWT_SECRET,
            {
                expiresIn: "15m"
            }
        )

        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        })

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


export async function verifyEmail(req, res) {
    try {
        const { otp, email } = req.body

        if (!otp || !email) {
            return res.status(400).json({
                message: "otp and email are required"
            })
        }

        
        const otpHash = crypto.createHash("sha256").update(String(otp)).digest("hex");

        const otpDoc = await otpModel.findOne({
            email,
            otpHash
        })

        if (!otpDoc) {
            return res.status(400).json({
                message: "Invalid OTP"
            })
        }

        // { new: true } se updated user wapas aata hai, warna verified purani (false) dikhti
        const user = await userModel.findByIdAndUpdate(
            otpDoc.user,
            { verified: true },
            { new: true }
        )

        await otpModel.deleteMany({
            user: otpDoc.user
        })

        return res.status(200).json({
            message: "Email verified successfully",
            user: {
                username: user.username,
                email: user.email,
                verified: user.verified
            }
        })
    } catch (error) {
        console.error("verifyEmail error:", error);
        return res.status(500).json({
            message: "Something went wrong during email verification"
        })
    }
}

export async function setPassword(req, res) {
    try {
        const { email, password } = req.body;
        const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
        if (!normalizedEmail || !password) {
            return res.status(400).json({ message: "email and password are required" });
        }
        if (String(password).length < 8) {
            return res.status(400).json({ message: "Password must be at least 8 characters" });
        }

        const user = await userModel.findOne({ email: normalizedEmail });
        if (!user || !user.verified) {
            return res.status(400).json({ message: "Verify your email before setting a password" });
        }
        if (user.password) {
            return res.status(409).json({ message: "Password is already set. Use that password to log in." });
        }

        user.password = await bcrypt.hash(password, 10);
        await user.save();
        return res.status(200).json({ message: "Password set successfully" });
    } catch (error) {
        console.error("setPassword error:", error);
        return res.status(500).json({ message: "Could not set password" });
    }
}
