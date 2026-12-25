import {z} from "zod";

export const taskStatusSchema = z.enum([
    "PENDING",
    "IN_PROGRESS",
    "COMPLETED"
]);

export const taskPrioritySchema = z.enum([
    "LOW",
    "MEDIUM",
    "HIGH"
]);

export const createTaskSchema = z.object({
    title: z
        .string()
        .trim()
        .min(1, "Title is required")
        .max(200, "Title cannot exceed 200 characters"),
    description: z
        .string()
        .trim()
        .max(5000)
        .nullable()
        .optional(),
    status: taskStatusSchema.default("PENDING"),
    priority: taskPrioritySchema.default("MEDIUM"),
    dueDate: z
        .string()
        .datetime({ offset: true })
        .nullable()
        .optional()
}).strict();

export const taskIdSchema = z.string().uuid();

export type CreateTaskInput = z.infer<typeof createTaskSchema>;


export const updateTaskSchema = z.object({

  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(200)
    .optional(),

  description: z
    .string()
    .trim()
    .max(5000)
    .nullable()
    .optional(),

  status: taskStatusSchema.optional(),

  priority: taskPrioritySchema.optional(),

  dueDate: z
    .string()
    .datetime({ offset: true })
    .nullable()
    .optional()

})
.strict()
.refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "At least one field must be provided"
  }
);

export type UpdateTaskInput = z.infer<
  typeof updateTaskSchema
>;


