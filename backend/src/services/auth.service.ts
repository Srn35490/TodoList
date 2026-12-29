import bcrypt from "bcrypt";
import {Prisma} from "@prisma/client";
import {prisma} from "../config/database";
import { AppError } from "../utils/app-error";

import type {
    RegisterInput,
    LoginInput
} from "../schemas/auth.schema";
import { email } from "zod";

const SALT_ROUNDS = 12;

const publicUserSelect = {
    id: true,
    name: true,
    email: true,
    createdAt: true
} satisfies Prisma.UserSelect;

export const registerUser = async (input: RegisterInput) => {
    const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
    try{
        return await prisma.user.create({
            data: {
                name: input.name,
                email: input.email,
                passwordHash
            },
            select: publicUserSelect
        });
    }catch(error){
        if(error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"){
            throw new AppError(409, "Email already registered");
        }
        throw error;
    }
}

export const loginUser = async (input: LoginInput) => {
    const usr = await prisma.user.findUnique({
        where: {
            email: input.email
        }
    });
    if(!usr){throw new AppError(401, "Invalid email or password");}
    const isPasswordValid = await bcrypt.compare(input.password, usr.passwordHash);
    if(!isPasswordValid){throw new AppError(401, "Invalid email or password");}
    return {
        id: usr.id,
        name: usr.name,
        email: usr.email,
        createdAt: usr.createdAt
    };
};

export const getUserById = async (userId: string) => {
    const user = await prisma.user.findUnique({
        where: {
            id: userId
        },
        select: publicUserSelect
    });
    if(!user){return new AppError(401, "User not found");}
    return user;
}