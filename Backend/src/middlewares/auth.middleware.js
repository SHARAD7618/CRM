import jwt from "jsonwebtoken";
import config from "../config/config.js";
import userModel from "../models/user.model.js";


export const authMiddleware = async (req, res, next) => {
    try {
       

        const token = req.headers.authorization?.split(" ")[ 1 ];

        if (!token) {
            return res.status(401).json({
                message: "token not found"
            })
        }

       
        const decoded = jwt.verify(token, config.JWT_SECRET)

      
        const user = await userModel.findById(decoded.id).select("-password")

        if (!user) {
            return res.status(401).json({
                message: "user not found"
            })
        }

        
        req.user = user
        next()
    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token"
        })
    }
}