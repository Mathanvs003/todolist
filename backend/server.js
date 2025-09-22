const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const bodyParser = require("body-parser");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = "your-secret-key-change-this-in-production";

// Middleware
app.use(cors());
app.use(bodyParser.json());
// Fix: Point to the frontend/public directory
app.use(express.static(path.join(__dirname, "../frontend/public")));

// In-memory storage (in production, use a database)
let users = [];
let todos = [];

// Helper function to find user by email
const findUserByEmail = (email) => users.find((user) => user.email === email);

// Helper function to find user by id
const findUserById = (id) => users.find((user) => user.id === id);

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Access token required" });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: "Invalid token" });
    }
    req.user = user;
    next();
  });
};

// Routes

// Serve the main page
app.get("/", (req, res) => {
  // Fix: Point to the frontend/public directory
  res.sendFile(path.join(__dirname, "../frontend/public", "index.html"));
});

// User Registration
app.post("/api/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check if user already exists
    if (findUserByEmail(email)) {
      return res.status(400).json({ error: "User already exists" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = {
      id: Date.now().toString(),
      name,
      email,
      password: hashedPassword,
    };

    users.push(user);

    // Generate JWT token
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET);

    res.status(201).json({
      message: "User created successfully",
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

// User Login
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user
    const user = findUserByEmail(email);
    if (!user) {
      return res.status(400).json({ error: "Invalid credentials" });
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(400).json({ error: "Invalid credentials" });
    }

    // Generate JWT token
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET);

    res.json({
      message: "Login successful",
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

// Get user todos
app.get("/api/todos", authenticateToken, (req, res) => {
  const userTodos = todos.filter((todo) => todo.userId === req.user.userId);
  res.json(userTodos);
});

// Create new todo
app.post("/api/todos", authenticateToken, (req, res) => {
  try {
    const { text, dueDate } = req.body;
    const todo = {
      id: Date.now().toString(),
      userId: req.user.userId,
      text,
      dueDate: dueDate || null,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    todos.push(todo);
    res.status(201).json(todo);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

// Update todo
app.put("/api/todos/:id", authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const { text, completed, dueDate } = req.body;

    const todoIndex = todos.findIndex(
      (todo) => todo.id === id && todo.userId === req.user.userId
    );

    if (todoIndex === -1) {
      return res.status(404).json({ error: "Todo not found" });
    }

    todos[todoIndex] = {
      ...todos[todoIndex],
      text,
      completed,
      dueDate: dueDate || null,
    };
    res.json(todos[todoIndex]);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

// Delete todo
app.delete("/api/todos/:id", authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const todoIndex = todos.findIndex(
      (todo) => todo.id === id && todo.userId === req.user.userId
    );

    if (todoIndex === -1) {
      return res.status(404).json({ error: "Todo not found" });
    }

    todos.splice(todoIndex, 1);
    res.json({ message: "Todo deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

// Download todos history
app.get("/api/todos/download", authenticateToken, (req, res) => {
  try {
    const userTodos = todos.filter((todo) => todo.userId === req.user.userId);
    const user = findUserById(req.user.userId);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const data = {
      user: {
        name: user.name,
        email: user.email,
      },
      todos: userTodos,
      exportedAt: new Date().toISOString(),
      totalTodos: userTodos.length,
      completedTodos: userTodos.filter((todo) => todo.completed).length,
      pendingTodos: userTodos.filter((todo) => !todo.completed).length,
      overdueTodos: userTodos.filter((todo) => {
        if (!todo.dueDate || todo.completed) return false;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const dueDate = new Date(todo.dueDate);
        return dueDate < today;
      }).length,
    };

    // Set headers for file download
    res.setHeader("Content-Type", "application/json");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="todos-${user.name.replace(/\s+/g, "_")}-${
        new Date().toISOString().split("T")[0]
      }.json"`
    );

    // Send the data
    res.json(data);
  } catch (error) {
    console.error("Download error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
