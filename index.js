import dotenv from "dotenv";
dotenv.config();

import cookieParser from "cookie-parser";
import express from "express";
import mongoose from "mongoose";
import path from "path";
import { checkAuthentication } from "./middlewares/authentication.middleware.js";
import Blog from "./models/blog.js";
import userRoutes from "./routes/user.routes.js";
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error("❌ MONGODB_URI is not defined");
}


mongoose
  .connect(MONGODB_URI)
  .then((e) => console.log("Connected to MongoDB"));

const app = express();
const port = PORT;

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static('public'));
app.use(checkAuthentication);
app.use("/user", userRoutes);
app.set("view engine", "ejs");
app.set("views", path.join(path.resolve("./views")));

app.get("/", async (req, res) => {
  try {
    const recentBlogs = await Blog.find()
      .populate("createdBy", "fullname email")
      .sort({ createdAt: -1 })
      .limit(3);

    res.render("home", {
      user: req.user,
      recentBlogs: recentBlogs
    });
  } catch (error) {
    res.render("home", {
      user: req.user,
      recentBlogs: []
    });
  }
});

app.get("/blogs", async (req, res) => {
  try {
    const blogs = await Blog.find()
      .populate("createdBy", "email fullname")
      .sort({ createdAt: -1 });

    res.render("blogs", {
      user: req.user,
      blogs: blogs
    });
  } catch (error) {
    console.error("Error fetching blogs:", error);
    res.render("blogs", {
      user: req.user,
      blogs: [],
      error: "Error loading blogs"
    });
  }
});

// GET - View Individual Blog
app.get("/blog/:id", async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id).populate("createdBy", "email fullname");

    if (!blog) {
      return res.status(404).render("404", { message: "Blog not found" });
    }

    // Increment views
    blog.views = (blog.views || 0) + 1;
    await blog.save();

    res.render("blogDetail", {
      blog: blog,
      user: req.user,
    });
  } catch (error) {
    console.error("Error fetching blog:", error);
    res.status(500).render("404", { message: "Error loading blog" });
  }
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
