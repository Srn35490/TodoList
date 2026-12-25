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

const testUser = {
  name: "Test User",
  email: "test@example.com",
  password: "SecurePassword123!"
};

const databaseUrl = new URL(process.env.DATABASE_URL ?? "");
if(
    databaseUrl.pathname !== "/todo_test_db" || 
    process.env.NODE_ENV !== "test"
){
    throw new Error("Tests require the test database");
}

const app = require("../../src/app").default;
const {prisma} = require("../../src/config/database");


describe("Authentication API", () => {

  beforeEach(async () => {
    await prisma.task.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe("POST /api/auth/register", () => {
    it("should register a new user", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send(testUser);

      expect(response.status).toBe(201);

      expect(response.body.user.email)
        .toBe(testUser.email);

      expect(response.body.user)
        .not.toHaveProperty("passwordHash");

      expect(response.headers["set-cookie"])
        .toBeDefined();
    });

    it("should reject duplicate emails", async () => {
      await request(app)
        .post("/api/auth/register")
        .send(testUser);

      const response = await request(app)
        .post("/api/auth/register")
        .send(testUser);

      expect(response.status).toBe(409);
    });

    it("should reject invalid email addresses", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...testUser,
          email: "invalid-email"
        });

      expect(response.status).toBe(400);
    });

    it("should reject short passwords", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...testUser,
          password: "123"
        });

      expect(response.status).toBe(400);
    });

    it("should store a hashed password", async () => {
      await request(app)
        .post("/api/auth/register")
        .send(testUser);

      const user = await prisma.user.findUnique({
        where: {
          email: testUser.email
        }
      });

      expect(user).not.toBeNull();

      expect(user.passwordHash)
        .not.toBe(testUser.password);
    });
  });

  describe("POST /api/auth/login", () => {
    beforeEach(async () => {
      await request(app)
        .post("/api/auth/register")
        .send(testUser);
    });

    it("should log in with valid credentials", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: testUser.email,
          password: testUser.password
        });

      expect(response.status).toBe(200);

      expect(response.body.user.email)
        .toBe(testUser.email);

      expect(response.headers["set-cookie"])
        .toBeDefined();
    });

    it("should reject incorrect passwords", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: testUser.email,
          password: "IncorrectPassword"
        });

      expect(response.status).toBe(401);
    });

    it("should reject unknown users", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "unknown@example.com",
          password: testUser.password
        });

      expect(response.status).toBe(401);
    });
  });

  describe("GET /api/auth/me", () => {
    it("should return the authenticated user", async () => {
      const agent = request.agent(app);

      await agent
        .post("/api/auth/register")
        .send(testUser);

      const response = await agent
        .get("/api/auth/me");

      expect(response.status).toBe(200);

      expect(response.body.user.email)
        .toBe(testUser.email);
    });

    it("should reject unauthenticated requests", async () => {
      const response = await request(app)
        .get("/api/auth/me");

      expect(response.status).toBe(401);
    });

    it("should reject invalid authentication tokens", async () => {
      const response = await request(app)
        .get("/api/auth/me")
        .set("Cookie", "access_token=invalid-token");

      expect(response.status).toBe(401);
    });
  });

  describe("POST /api/auth/logout", () => {
    it("should log out the authenticated user", async () => {
      const agent = request.agent(app);

      await agent
        .post("/api/auth/register")
        .send(testUser);

      const logoutResponse = await agent
        .post("/api/auth/logout");

      expect(logoutResponse.status).toBe(204);

      const profileResponse = await agent
        .get("/api/auth/me");

      expect(profileResponse.status).toBe(401);
    });
  });
});