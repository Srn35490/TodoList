import {Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/app-error";

export const errorHandler = (
    error: unknown,
    _req: Request,
    res: Response,
    next: NextFunction
): void => {
    if(res.headersSent){
        next(error);
        return;
    }
    if(error instanceof ZodError){
        res.status(400).json({
            message: "Validation failed",
            errors: error.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });
        return;
    }
    if(error instanceof AppError){
        res.status(error.statusCode).json({
            message: error.message
        });

        return;
    }
    if(error instanceof SyntaxError && "status" in error && error.status === 400){
        res.status(400).json({message: "Invalid JSON request body"});
        return;
    }
    if ( error instanceof Error && "status" in error && error.status === 413) {
        res.status(413).json({
            message: "Request body too large"
        });
        return;
    }

    res.status(500).json({
        message: "Internal server error"
    });
};