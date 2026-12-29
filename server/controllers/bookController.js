const db = require("../config/db");

const addBook = (req, res) => {
  const { title, author, category, book_condition, description, image } = req.body || {};
  if (typeof title !== "string" || !title.trim() || typeof author !== "string" || !author.trim() || typeof category !== "string" || !category.trim()) {
    return res.status(400).json({ success: false, message: "Title, author and category are required." });
  }
  const condition = ["New", "Good", "Fair"].includes(book_condition) ? book_condition : "Good";
  db.query(
    "INSERT INTO books (user_id, title, author, category, book_condition, description, image) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [req.user.id, title.trim(), author.trim(), category.trim(), condition,
      typeof description === "string" ? description.trim() : "",
      typeof image === "string" ? image.trim() : ""],
    (err, result) => {
      if (err) return res.status(500).json({ success: false, message: "Unable to add this book." });
      return res.status(201).json({ success: true, message: "Book Added Successfully", bookId: result.insertId });
    }
  );
};

const getBooks = (req, res) => {
  db.query("SELECT books.*, users.name AS owner, users.college AS owner_college FROM books JOIN users ON books.user_id = users.id ORDER BY books.created_at DESC", (err, rows) => {
    if (err) return res.status(500).json({ success: false, message: "Unable to load books." });
    return res.status(200).json({ success: true, books: rows });
  });
};

const searchBooks = (req, res) => {
  const { keyword, category } = req.query;
  let sql = "SELECT books.*, users.name AS owner, users.college AS owner_college FROM books JOIN users ON books.user_id = users.id WHERE 1=1";
  const params = [];
  if (typeof keyword === "string" && keyword.trim()) {
    const term = `%${keyword.trim()}%`;
    sql += " AND (books.title LIKE ? OR books.author LIKE ? OR books.category LIKE ?)";
    params.push(term, term, term);
  }
  if (typeof category === "string" && category.trim() && category !== "All") {
    sql += " AND books.category = ?";
    params.push(category.trim());
  }
  sql += " ORDER BY books.created_at DESC";
  db.query(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ success: false, message: "Unable to search books." });
    return res.status(200).json({ success: true, books: rows });
  });
};

const getBookById = (req, res) => {
  db.query(
    "SELECT books.*, users.name AS owner, users.college AS owner_college FROM books JOIN users ON books.user_id = users.id WHERE books.id = ?",
    [req.params.id],
    (err, rows) => {
      if (err) return res.status(500).json({ success: false, message: "Unable to load this book." });
      if (!rows.length) return res.status(404).json({ success: false, message: "Book not found." });
      return res.status(200).json({ success: true, book: rows[0] });
    }
  );
};

const getUserBooks = (req, res) => {
  db.query("SELECT * FROM books WHERE user_id = ? ORDER BY created_at DESC", [req.user.id], (err, rows) => {
    if (err) return res.status(500).json({ success: false, message: "Unable to load your books." });
    return res.status(200).json({ success: true, books: rows });
  });
};

const updateBook = (req, res) => {
  const { title, author, category, book_condition, description, image } = req.body || {};
  if (typeof title !== "string" || !title.trim() || typeof author !== "string" || !author.trim() || typeof category !== "string" || !category.trim()) {
    return res.status(400).json({ success: false, message: "Title, author and category are required." });
  }
  const condition = ["New", "Good", "Fair"].includes(book_condition) ? book_condition : "Good";
  db.query(
    "UPDATE books SET title=?, author=?, category=?, book_condition=?, description=?, image=? WHERE id=? AND user_id=?",
    [title.trim(), author.trim(), category.trim(), condition,
      typeof description === "string" ? description.trim() : "",
      typeof image === "string" ? image.trim() : "", req.params.id, req.user.id],
    (err, result) => {
      if (err) return res.status(500).json({ success: false, message: "Unable to update this book." });
      if (!result.affectedRows) {
        return db.query("SELECT id FROM books WHERE id=? AND user_id=?", [req.params.id, req.user.id], (checkErr, rows) => {
          if (checkErr) return res.status(500).json({ success: false, message: "Unable to verify book ownership." });
          if (!rows.length) return res.status(404).json({ success: false, message: "Book not found or you do not own it." });
          return res.status(200).json({ success: true, message: "Book Updated Successfully" });
        });
      }
      return res.status(200).json({ success: true, message: "Book Updated Successfully" });
    }
  );
};

const deleteBook = (req, res) => {
  db.query("DELETE FROM books WHERE id = ? AND user_id = ?", [req.params.id, req.user.id], (err, result) => {
    if (err) return res.status(500).json({ success: false, message: "Unable to delete this book." });
    if (!result.affectedRows) return res.status(404).json({ success: false, message: "Book not found or you do not own it." });
    return res.status(200).json({ success: true, message: "Book Deleted Successfully" });
  });
};

module.exports = { addBook, getBooks, searchBooks, getBookById, getUserBooks, updateBook, deleteBook };
