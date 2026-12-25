import jwt from "jsonwebtoken";
import {env} from "../config/env";

const TOKEN_ISSUER = "todo-api";
const TOKEN_AUDIENCE = "todo-client";

export const generateToken = (userId: string): string => {
    return jwt.sign(
        {sub: userId},
        env.JWT_SECRET,
        {
            algorithm: "HS256",
            expiresIn: "1h",
            issuer: TOKEN_ISSUER,
            audience: TOKEN_AUDIENCE
        }
    );
};

export const verifyToken = (token: string): string => {
    const payload = jwt.verify(
        token,
        env.JWT_SECRET,
        {
            algorithms: ["HS256"],
            issuer: TOKEN_ISSUER,
            audience: TOKEN_AUDIENCE
        }
    );
    if(
        typeof payload === "string" || typeof payload.sub !== "string" || !payload.sub
    ){
        throw new Error("Invalid token payload");
    }
    return payload.sub;
}