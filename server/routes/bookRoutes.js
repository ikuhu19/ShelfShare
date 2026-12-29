const express = require("express");
const router = express.Router();
const { authenticate } = require("../middleware/auth");
const { addBook, getBooks, searchBooks, getBookById, getUserBooks, updateBook, deleteBook } = require("../controllers/bookController");

router.get("/all", getBooks);
router.get("/search", searchBooks);
router.get("/:id", getBookById);
router.use(authenticate);
router.post("/add", addBook);
router.get("/user/:userId", getUserBooks);
router.put("/:id", updateBook);
router.delete("/:id", deleteBook);

module.exports = router;
