import type {
    Request,
    Response,
    NextFunction
} from "express";

import { verifyToken } from "../utils/jwt";
import { AppError } from "../utils/app-error";

export const requireAuth = (
    req: Request,
    _res: Response,
    next: NextFunction
) : void => {
    const token = req.cookies?.access_token;
    if (typeof token !== "string" || !token){
        next(new AppError(401, "Authentication required"));
        return;
    }
    try{
        req.userId = verifyToken(token);
    }catch{
        next(new AppError(401, "Invalid or expired authentication error"));
        return;
    }
    next();
};