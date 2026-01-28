import dotenv from 'dotenv';
dotenv.config();

import cloudinary from 'cloudinary';
import express from "express";
import multer from "multer";
import CloudinaryStorage from 'multer-storage-cloudinary';
import Blog from "../models/blog.js";
import User from "../models/users.js";

const router = express.Router();

// Cloudinary configuration
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

//cloudinary storage
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "blog-uploads",
    upload_preset: "blog-uploads",
    allowed_formats: ["jpg", "jpeg", "png", "gif"],
    resource_type: "auto"
  },
});
// // Multer configuration for file uploads
// const storage = multer.diskStorage({
//   destination: (req, file, cb) => {
//     cb(null, "public/uploads/");
//   },
//   filename: (req, file, cb) => {
//     const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
//     cb(null, file.fieldname + "-" + uniqueSuffix + file.originalname.substring(file.originalname.lastIndexOf(".")));
//   }
// });

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  }
});

router.get("/login", (req, res) => {
  res.render("login");
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    // console.log(email,password);

    const token = await User.matchPassword(email, password);
    if (!token) {
      return res.status(401).render("login", { error: "Invalid credentials" });
    }
    // console.log("User", token);
    res.cookie("token", token).redirect("/");
  } catch (error) {
    console.error("Login error:", error.message);
    return res.render("login", { error: error.message || "Login failed" });
  }
});

router.get("/register", (req, res) => {
  res.render("signup");
});

router.post("/register", async (req, res) => {
  try {
    const { fullname, email, password } = req.body;
    // console.log("req.body:", req.body);

    await User.create({
      fullname,
      email,
      password,
    });
    res.redirect("/user/login");
  } catch (error) {
    console.error("Registration error:", error.message);
    res.status(400).render("signup", { error: error.message || "Registration failed" });
  }
});

router.get("/logout", (req, res) => {
  res.clearCookie("token").redirect("/");
});

// GET - Show Add Blog Form (Protected)
router.get("/add-blog", (req, res) => {
  if (!req.user) {
    return res.redirect("/user/login");
  }
  res.render("addBlog");
});

// POST - Create Blog
router.post("/blog/create", upload.single("coverImage"), async (req, res) => {
  if (!req.user) {
    return res.redirect("/user/login");
  }

  try {
    // console.log("req.file: ", req.file);

    const { title, content, category, tags } = req.body;
    const coverImage = req.file ? req.file.secure_url : null;

    // console.log("Blog data:", { title, content, category, tags, coverImage });

    if (!title || !content || !category) {
      return res.render("addBlog", { error: "Please fill in all required fields" });
    }

    // TODO: Save to DB once Blog model is created
    const blog = await Blog.create({
      title,
      content,
      category,
      coverImage,
      tags: tags ? tags.split(',').map(t => t.trim()) : [],
      createdBy: req.user._id,
    });

    // console.log("Blog created:", blog);
    res.redirect(`/blog/${blog._id}`);
  } catch (error) {
    console.error("Blog creation error:", error);
    res.render("addBlog", { error: error.message || "Failed to create blog" });
  }
});

// GET - Show Edit Blog Form
router.get("/blog/edit/:id", async (req, res) => {
  if (!req.user) return res.redirect("/user/login");

  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) return res.status(404).render("404", { message: "Blog not found" });

    // Ensure only the owner can edit
    if (blog.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).render("404", { message: "You are not authorized to edit this story" });
    }

    res.render("editBlog", { blog });
  } catch (error) {
    res.status(500).render("404", { message: "Error loading editor" });
  }
});

// POST - Update Blog
router.post("/blog/update/:id", upload.single("coverImage"), async (req, res) => {
  if (!req.user) return res.redirect("/user/login");

  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) return res.status(404).render("404", { message: "Blog not found" });

    if (blog.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).render("404", { message: "Unauthorized" });
    }

    const { title, content, category, tags } = req.body;
    const updateData = {
      title,
      content,
      category,
      tags: tags ? tags.split(',').map(t => t.trim()) : [],
    };

    if (req.file) {
      updateData.coverImage = req.file.secure_url;
    }

    await Blog.findByIdAndUpdate(req.params.id, updateData);
    res.redirect(`/blog/${blog._id}`);
  } catch (error) {
    res.render("editBlog", { blog: req.body, error: "Failed to update story" });
  }
});

// POST - Delete Blog
router.post("/blog/delete/:id", async (req, res) => {
  if (!req.user) return res.redirect("/user/login");

  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) return res.status(404).render("404", { message: "Blog not found" });

    if (blog.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).render("404", { message: "Unauthorized" });
    }

    await Blog.findByIdAndDelete(req.params.id);
    res.redirect("/blogs");
  } catch (error) {
    res.status(500).redirect(`/blog/${req.params.id}`);
  }
});

export default router;
