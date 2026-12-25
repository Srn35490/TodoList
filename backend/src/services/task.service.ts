import { Prisma } from "@prisma/client";
import {prisma} from "../config/database";
import { AppError } from "../utils/app-error";
import type { CreateTaskInput,UpdateTaskInput } from "../schemas/task.schema";

export const createTask = async (userId: string, input: CreateTaskInput) => {
    return prisma.$transaction(
        async (tx) => {
            const users = await tx.$queryRaw<Array<{id: string}>>`SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
            if (users.length === 0){
                throw new AppError(401, "User not found");
            }
            const result = await tx.task.aggregate({where: {userId}, _max: {position: true}});
            const position = (result._max.position ?? -1) + 1;
            return tx.task.create({
                data:{
                    title: input.title,
                    description: input.description ?? null,
                    status: input.status,
                    priority: input.priority,
                    dueDate: input.dueDate ? new Date(input.dueDate) : null,
                    position,
                    userId
                }
            });
        },{
            isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted
        }
    );
};


export const updateTask = async (
  userId: string,
  taskId: string,
  input: UpdateTaskInput
) => {

  try {
    return await prisma.task.update({
      where: {
        id: taskId,
        userId
      },

      data: {
        title: input.title,
        description: input.description,
        status: input.status,
        priority: input.priority,

        dueDate:
          input.dueDate === undefined
            ? undefined
            : input.dueDate === null
              ? null
              : new Date(input.dueDate),

        version: {
          increment: 1
        }
      }
    });

  } catch (error) {

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw new AppError(404, "Task not found");
    }

    throw error;
  }
};


export const deleteTask = async (
  userId: string,
  taskId: string
): Promise<void> => {

  const result = await prisma.task.deleteMany({
    where: {
      id: taskId,
      userId
    }
  });

  if (result.count === 0) {
    throw new AppError(404, "Task not found");
  }
};



export const getTasks = async (userId: string) => {
    return prisma.task.findMany({where: {userId}, orderBy: [{position: "asc"}, {id: "asc"}]});
};

export const getTaskById = async (userId: string, taskId: string) => {
    const task = await prisma.task.findFirst({where: {id: taskId, userId}});
    if(!task){throw new AppError(404, "Task not found");}
    return task;
};