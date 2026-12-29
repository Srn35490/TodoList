import dotenv from "dotenv";
import request from "supertest";

import {
  describe,
  beforeEach,
  afterAll,
  it,
  expect
} from "@jest/globals";

dotenv.config({
  path: ".env.test",
  override: true,
  quiet: true
});

const databaseUrl = new URL(
  process.env.DATABASE_URL ?? ""
);

if (
  databaseUrl.pathname !== "/todo_test_db" ||
  process.env.NODE_ENV !== "test"
) {
  throw new Error("Tests require the test database");
}

const app = require("../../src/app").default;

const { prisma } = require(
  "../../src/config/database"
);

const testUser = {
  name: "Task Test User",
  email: "taskuser@example.com",
  password: "SecurePassword123!"
};

const testTask = {
  title: "Complete project documentation",
  description: "Write installation instructions",
  priority: "HIGH",
  dueDate: "2026-12-30T18:00:00.000Z"
};

const createAuthenticatedAgent = async () => {
  const agent = request.agent(app);

  const response = await agent
    .post("/api/auth/register")
    .send(testUser);

  expect(response.status).toBe(201);

  return {
    agent,
    user: response.body.user
  };
};

describe("Task API", () => {

  beforeEach(async () => {
    await prisma.task.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe("POST /api/tasks", () => {

    it("should create a task for an authenticated user", async () => {
      const { agent, user } =
        await createAuthenticatedAgent();

      const response = await agent
        .post("/api/tasks")
        .send(testTask);

      expect(response.status).toBe(201);

      expect(response.body.task).toMatchObject({
        title: testTask.title,
        description: testTask.description,
        priority: "HIGH",
        status: "PENDING",
        position: 0,
        version: 0,
        userId: user.id
      });

      expect(response.body.task.id).toBeDefined();
    });

    it("should reject unauthenticated task creation", async () => {
      const response = await request(app)
        .post("/api/tasks")
        .send(testTask);

      expect(response.status).toBe(401);
    });

    it("should reject a task without a title", async () => {
      const { agent } =
        await createAuthenticatedAgent();

      const response = await agent
        .post("/api/tasks")
        .send({
          description: "Missing task title"
        });

      expect(response.status).toBe(400);
    });

    it("should reject invalid task priority", async () => {
      const { agent } =
        await createAuthenticatedAgent();

      const response = await agent
        .post("/api/tasks")
        .send({
          ...testTask,
          priority: "URGENT"
        });

      expect(response.status).toBe(400);
    });

    it("should reject client-supplied userId", async () => {
      const { agent } =
        await createAuthenticatedAgent();

      const response = await agent
        .post("/api/tasks")
        .send({
          ...testTask,
          userId: "another-user-id"
        });

      expect(response.status).toBe(400);
    });

    it("should assign sequential task positions", async () => {
      const { agent } =
        await createAuthenticatedAgent();

      const firstResponse = await agent
        .post("/api/tasks")
        .send({
          title: "First task"
        });

      const secondResponse = await agent
        .post("/api/tasks")
        .send({
          title: "Second task"
        });

      expect(firstResponse.status).toBe(201);
      expect(secondResponse.status).toBe(201);

      expect(firstResponse.body.task.position)
        .toBe(0);

      expect(secondResponse.body.task.position)
        .toBe(1);
    });

    it("should persist the task in the database", async () => {
      const { agent, user } =
        await createAuthenticatedAgent();

      const response = await agent
        .post("/api/tasks")
        .send(testTask);

      expect(response.status).toBe(201);

      const savedTask = await prisma.task.findUnique({
        where: {
          id: response.body.task.id
        }
      });

      expect(savedTask).not.toBeNull();

      expect(savedTask).toMatchObject({
        title: testTask.title,
        userId: user.id,
        status: "PENDING"
      });
    });

    it("should assign unique positions during concurrent creation", async () => {
        const { agent } =
        await createAuthenticatedAgent();

        const responses = await Promise.all(
            Array.from({ length: 5 }, (_, index) =>
            agent.post("/api/tasks").send({
            title: `Concurrent task ${index + 1}`
        })
        ));

        for (const response of responses) {
        expect(response.status).toBe(201);
        }

        const positions = responses
            .map((response) => response.body.task.position)
            .sort((a, b) => a - b);

        expect(positions).toEqual([0, 1, 2, 3, 4]);
    });


  });

  describe("GET /api/tasks/:id", () => {

  it("should return a specific task", async () => {
    const { agent } =
      await createAuthenticatedAgent();

    const created = await agent
      .post("/api/tasks")
      .send(testTask);

    expect(created.status).toBe(201);

    const taskId = created.body.task.id;

    const response = await agent
      .get(`/api/tasks/${taskId}`);

    expect(response.status).toBe(200);

    expect(response.body.task.id).toBe(taskId);

    expect(response.body.task.title)
      .toBe(testTask.title);
  });

  it("should reject an invalid task ID", async () => {
    const { agent } =
      await createAuthenticatedAgent();

    const response = await agent
      .get("/api/tasks/invalid-id");

    expect(response.status).toBe(400);
  });

  it("should return 404 for a nonexistent task", async () => {
    const { agent } =
      await createAuthenticatedAgent();

    const response = await agent.get(
      "/api/tasks/550e8400-e29b-41d4-a716-446655440000"
    );

    expect(response.status).toBe(404);
  });

  it("should prevent access to another user's task", async () => {
    const { agent: firstAgent } =
      await createAuthenticatedAgent();

    const created = await firstAgent
      .post("/api/tasks")
      .send(testTask);

    expect(created.status).toBe(201);

    const secondAgent = request.agent(app);

    const registration = await secondAgent
      .post("/api/auth/register")
      .send({
        name: "Second User",
        email: "second@example.com",
        password: "SecurePassword123!"
      });

    expect(registration.status).toBe(201);

    const response = await secondAgent.get(
      `/api/tasks/${created.body.task.id}`
    );

    expect(response.status).toBe(404);
  });

});

describe("GET /api/tasks", () => {

  it("should return an empty task list", async () => {
    const { agent } =
      await createAuthenticatedAgent();

    const response = await agent.get("/api/tasks");

    expect(response.status).toBe(200);
    expect(response.body.tasks).toEqual([]);
  });

  it("should return tasks in position order", async () => {
    const { agent } =
      await createAuthenticatedAgent();

    await agent.post("/api/tasks").send({
      title: "First task"
    });

    await agent.post("/api/tasks").send({
      title: "Second task"
    });

    const response = await agent.get("/api/tasks");

    expect(response.status).toBe(200);
    expect(response.body.tasks).toHaveLength(2);

    expect(response.body.tasks[0].title)
      .toBe("First task");

    expect(response.body.tasks[1].title)
      .toBe("Second task");
  });

  it("should reject unauthenticated requests", async () => {
    const response = await request(app)
      .get("/api/tasks");

    expect(response.status).toBe(401);
  });

  it("should not return another user's tasks", async () => {
    const { agent: firstAgent } =
      await createAuthenticatedAgent();

    await firstAgent.post("/api/tasks").send({
      title: "Private task"
    });

    const secondAgent = request.agent(app);

    const registration = await secondAgent
      .post("/api/auth/register")
      .send({
        name: "Second User",
        email: "second@example.com",
        password: "SecurePassword123!"
      });

    expect(registration.status).toBe(201);

    const response = await secondAgent
      .get("/api/tasks");

    expect(response.status).toBe(200);
    expect(response.body.tasks).toEqual([]);
  });

});

describe("PATCH /api/tasks/:id", () => {

  it("should update an existing task", async () => {
    const { agent } = await createAuthenticatedAgent();

    const created = await agent
      .post("/api/tasks")
      .send(testTask);

    expect(created.status).toBe(201);

    const response = await agent
      .patch(`/api/tasks/${created.body.task.id}`)
      .send({
        title: "Updated task",
        status: "COMPLETED"
      });

    expect(response.status).toBe(200);

    expect(response.body.task).toMatchObject({
      title: "Updated task",
      status: "COMPLETED",
      version: 1
    });

    // Unchanged fields should remain unchanged
    expect(response.body.task.description)
      .toBe(testTask.description);

    expect(response.body.task.priority)
      .toBe(testTask.priority);
  });

  it("should reject an empty update", async () => {
    const { agent } = await createAuthenticatedAgent();

    const created = await agent
      .post("/api/tasks")
      .send(testTask);

    expect(created.status).toBe(201);

    const response = await agent
      .patch(`/api/tasks/${created.body.task.id}`)
      .send({});

    expect(response.status).toBe(400);
  });

  it("should reject an invalid task status", async () => {
    const { agent } = await createAuthenticatedAgent();

    const created = await agent
      .post("/api/tasks")
      .send(testTask);

    expect(created.status).toBe(201);

    const response = await agent
      .patch(`/api/tasks/${created.body.task.id}`)
      .send({
        status: "INVALID"
      });

    expect(response.status).toBe(400);
  });

  it("should allow clearing optional fields", async () => {
    const { agent } = await createAuthenticatedAgent();

    const created = await agent
      .post("/api/tasks")
      .send(testTask);

    expect(created.status).toBe(201);

    const response = await agent
      .patch(`/api/tasks/${created.body.task.id}`)
      .send({
        description: null,
        dueDate: null
      });

    expect(response.status).toBe(200);
    expect(response.body.task.description).toBeNull();
    expect(response.body.task.dueDate).toBeNull();
  });

  it("should reject updates to protected fields", async () => {
    const { agent } = await createAuthenticatedAgent();

    const created = await agent
      .post("/api/tasks")
      .send(testTask);

    expect(created.status).toBe(201);

    const response = await agent
      .patch(`/api/tasks/${created.body.task.id}`)
      .send({
        userId: "another-user-id",
        position: 100
      });

    expect(response.status).toBe(400);
  });

  it("should reject unauthenticated updates", async () => {
    const response = await request(app)
      .patch("/api/tasks/550e8400-e29b-41d4-a716-446655440000")
      .send({
        title: "Unauthorized update"
      });

    expect(response.status).toBe(401);
  });

  it("should return 404 for a nonexistent task", async () => {
    const { agent } = await createAuthenticatedAgent();

    const response = await agent
      .patch("/api/tasks/550e8400-e29b-41d4-a716-446655440000")
      .send({
        title: "Updated title"
      });

    expect(response.status).toBe(404);
  });

  it("should prevent updating another user's task", async () => {
    const { agent: firstAgent } =
      await createAuthenticatedAgent();

    const created = await firstAgent
      .post("/api/tasks")
      .send(testTask);

    expect(created.status).toBe(201);

    const secondAgent = request.agent(app);

    const registration = await secondAgent
      .post("/api/auth/register")
      .send({
        name: "Second User",
        email: "second@example.com",
        password: "SecurePassword123!"
      });

    expect(registration.status).toBe(201);

    const taskId = created.body.task.id;

    const response = await secondAgent
      .patch(`/api/tasks/${taskId}`)
      .send({
        title: "Unauthorized update"
      });

    expect(response.status).toBe(404);

    const original = await firstAgent
      .get(`/api/tasks/${taskId}`);

    expect(original.status).toBe(200);
    expect(original.body.task.title).toBe(testTask.title);
  });

});


describe("DELETE /api/tasks/:id", () => {

  it("should delete an existing task", async () => {
    const { agent } = await createAuthenticatedAgent();

    const created = await agent
      .post("/api/tasks")
      .send(testTask);

    expect(created.status).toBe(201);

    const taskId = created.body.task.id;

    const response = await agent
      .delete(`/api/tasks/${taskId}`);

    expect(response.status).toBe(204);
    expect(response.text).toBe("");

    const retrieved = await agent
      .get(`/api/tasks/${taskId}`);

    expect(retrieved.status).toBe(404);

    const deletedTask = await prisma.task.findUnique({
      where: {
        id: taskId
      }
    });

    expect(deletedTask).toBeNull();
  });

  it("should reject unauthenticated deletion", async () => {
    const response = await request(app)
      .delete("/api/tasks/550e8400-e29b-41d4-a716-446655440000");

    expect(response.status).toBe(401);
  });

  it("should return 404 for a nonexistent task", async () => {
    const { agent } = await createAuthenticatedAgent();

    const response = await agent
      .delete("/api/tasks/550e8400-e29b-41d4-a716-446655440000");

    expect(response.status).toBe(404);
  });

  it("should reject an invalid task ID", async () => {
    const { agent } = await createAuthenticatedAgent();

    const response = await agent
      .delete("/api/tasks/invalid-id");

    expect(response.status).toBe(400);
  });

  it("should prevent deleting another user's task", async () => {
    const { agent: firstAgent } =
      await createAuthenticatedAgent();

    const created = await firstAgent
      .post("/api/tasks")
      .send(testTask);

    expect(created.status).toBe(201);

    const secondAgent = request.agent(app);

    const registration = await secondAgent
      .post("/api/auth/register")
      .send({
        name: "Second User",
        email: "second@example.com",
        password: "SecurePassword123!"
      });

    expect(registration.status).toBe(201);

    const taskId = created.body.task.id;

    const response = await secondAgent
      .delete(`/api/tasks/${taskId}`);

    expect(response.status).toBe(404);

    const original = await firstAgent
      .get(`/api/tasks/${taskId}`);

    expect(original.status).toBe(200);
  });

});



describe("GET /api/tasks - search and filtering", () => {

  it("should search tasks by title regardless of case", async () => {
    const { agent } = await createAuthenticatedAgent();

    await agent.post("/api/tasks").send({
      title: "Complete Project Documentation"
    }).expect(201);

    await agent.post("/api/tasks").send({
      title: "Buy groceries"
    }).expect(201);

    const response = await agent
      .get("/api/tasks")
      .query({ search: "PROJECT" });

    expect(response.status).toBe(200);
    expect(response.body.tasks).toHaveLength(1);
    expect(response.body.tasks[0].title)
      .toBe("Complete Project Documentation");
  });

  it("should search tasks by description", async () => {
    const { agent } = await createAuthenticatedAgent();

    await agent.post("/api/tasks").send({
      title: "Documentation",
      description: "Write deployment instructions"
    }).expect(201);

    const response = await agent
      .get("/api/tasks")
      .query({ search: "deployment" });

    expect(response.status).toBe(200);
    expect(response.body.tasks).toHaveLength(1);
  });

  it("should return an empty list when no tasks match", async () => {
    const { agent } = await createAuthenticatedAgent();

    await agent.post("/api/tasks")
      .send(testTask)
      .expect(201);

    const response = await agent
      .get("/api/tasks")
      .query({ search: "nonexistent-keyword" });

    expect(response.status).toBe(200);
    expect(response.body.tasks).toEqual([]);
  });

  it("should filter tasks by status", async () => {
    const { agent } = await createAuthenticatedAgent();

    await agent.post("/api/tasks").send({
      title: "Pending task",
      status: "PENDING"
    }).expect(201);

    await agent.post("/api/tasks").send({
      title: "Completed task",
      status: "COMPLETED"
    }).expect(201);

    const response = await agent
      .get("/api/tasks")
      .query({ status: "COMPLETED" });

    expect(response.status).toBe(200);
    expect(response.body.tasks).toHaveLength(1);
    expect(response.body.tasks[0].status)
      .toBe("COMPLETED");
  });

  it("should combine search and status filters", async () => {
    const { agent } = await createAuthenticatedAgent();

    await agent.post("/api/tasks").send({
      title: "Project documentation",
      status: "COMPLETED"
    }).expect(201);

    await agent.post("/api/tasks").send({
      title: "Project testing",
      status: "PENDING"
    }).expect(201);

    const response = await agent
      .get("/api/tasks")
      .query({
        search: "project",
        status: "PENDING"
      });

    expect(response.status).toBe(200);
    expect(response.body.tasks).toHaveLength(1);
    expect(response.body.tasks[0].title)
      .toBe("Project testing");
  });

  it("should reject an invalid status filter", async () => {
    const { agent } = await createAuthenticatedAgent();

    const response = await agent
      .get("/api/tasks")
      .query({ status: "INVALID" });

    expect(response.status).toBe(400);
  });

  it("should not expose another user's matching tasks", async () => {
    const { agent } = await createAuthenticatedAgent();

    await agent.post("/api/tasks").send({
      title: "Private project"
    }).expect(201);

    const secondAgent = request.agent(app);

    await secondAgent.post("/api/auth/register").send({
      name: "Second User",
      email: "second@example.com",
      password: "SecurePassword123!"
    }).expect(201);

    const response = await secondAgent
      .get("/api/tasks")
      .query({ search: "project" });

    expect(response.status).toBe(200);
    expect(response.body.tasks).toEqual([]);
  });

});


describe("PATCH /api/tasks/reorder", () => {

  it("should reorder tasks and persist their positions", async () => {
    const { agent } = await createAuthenticatedAgent();

    const first = await agent.post("/api/tasks")
      .send({ title: "First task" })
      .expect(201);

    const second = await agent.post("/api/tasks")
      .send({ title: "Second task" })
      .expect(201);

    const third = await agent.post("/api/tasks")
      .send({ title: "Third task" })
      .expect(201);

    const taskIds = [
      third.body.task.id,
      first.body.task.id,
      second.body.task.id
    ];

    const response = await agent
      .patch("/api/tasks/reorder")
      .send({ taskIds });

    expect(response.status).toBe(200);

    expect(
      response.body.tasks.map(
        (task: { id: string }) => task.id
      )
    ).toEqual(taskIds);

    // Retrieve tasks again to verify persistence
    const retrieved = await agent
      .get("/api/tasks")
      .expect(200);

    expect(
      retrieved.body.tasks.map(
        (task: { id: string }) => task.id
      )
    ).toEqual(taskIds);

    expect(
      retrieved.body.tasks.map(
        (task: { position: number }) => task.position
      )
    ).toEqual([0, 1, 2]);
  });

  it("should reject duplicate task IDs", async () => {
    const { agent } = await createAuthenticatedAgent();

    const created = await agent.post("/api/tasks")
      .send(testTask)
      .expect(201);

    const taskId = created.body.task.id;

    const response = await agent
      .patch("/api/tasks/reorder")
      .send({
        taskIds: [taskId, taskId]
      });

    expect(response.status).toBe(400);
  });

  it("should reject invalid task IDs", async () => {
    const { agent } = await createAuthenticatedAgent();

    const response = await agent
      .patch("/api/tasks/reorder")
      .send({
        taskIds: ["invalid-id"]
      });

    expect(response.status).toBe(400);
  });

  it("should reject an incomplete task list", async () => {
    const { agent } = await createAuthenticatedAgent();

    const first = await agent.post("/api/tasks")
      .send({ title: "First task" })
      .expect(201);

    await agent.post("/api/tasks")
      .send({ title: "Second task" })
      .expect(201);

    const response = await agent
      .patch("/api/tasks/reorder")
      .send({
        taskIds: [first.body.task.id]
      });

    expect(response.status).toBe(400);
  });

  it("should reject nonexistent task IDs", async () => {
    const { agent } = await createAuthenticatedAgent();

    await agent.post("/api/tasks")
      .send(testTask)
      .expect(201);

    const response = await agent
      .patch("/api/tasks/reorder")
      .send({
        taskIds: [
          "550e8400-e29b-41d4-a716-446655440000"
        ]
      });

    expect(response.status).toBe(400);
  });

  it("should prevent reordering another user's tasks", async () => {
    const { agent } = await createAuthenticatedAgent();

    const created = await agent.post("/api/tasks")
      .send(testTask)
      .expect(201);

    const secondAgent = request.agent(app);

    await secondAgent.post("/api/auth/register").send({
      name: "Second User",
      email: "second@example.com",
      password: "SecurePassword123!"
    }).expect(201);

    await secondAgent.post("/api/tasks")
      .send({ title: "Second user's task" })
      .expect(201);

    const response = await secondAgent
      .patch("/api/tasks/reorder")
      .send({
        taskIds: [created.body.task.id]
      });

    expect(response.status).toBe(400);

    const original = await agent
      .get(`/api/tasks/${created.body.task.id}`)
      .expect(200);

    expect(original.body.task.position).toBe(0);
  });

  it("should reject unauthenticated reordering", async () => {
    const response = await request(app)
      .patch("/api/tasks/reorder")
      .send({ taskIds: [] });

    expect(response.status).toBe(401);
  });

  it("should accept an empty list when the user has no tasks", async () => {
    const { agent } = await createAuthenticatedAgent();

    const response = await agent
      .patch("/api/tasks/reorder")
      .send({ taskIds: [] });

    expect(response.status).toBe(200);
    expect(response.body.tasks).toEqual([]);
  });

});


});












