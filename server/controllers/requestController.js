const db = require("../config/db");

const sendRequest = (req, res) => {
  const { book_id } = req.body || {};
  if (!Number.isSafeInteger(Number(book_id)) || Number(book_id) <= 0) {
    return res.status(400).json({ success: false, message: "A valid book ID is required." });
  }
  db.query("SELECT user_id, availability FROM books WHERE id = ?", [book_id], (err, books) => {
    if (err) return res.status(500).json({ success: false, message: "Unable to send request." });
    if (!books.length) return res.status(404).json({ success: false, message: "Book not found." });
    if (Number(books[0].user_id) === req.user.id) return res.status(400).json({ success: false, message: "You cannot request your own book." });
    if (!books[0].availability) return res.status(409).json({ success: false, message: "This book is no longer available." });

    db.query("SELECT id, status FROM exchange_requests WHERE book_id = ? AND requester_id = ?", [book_id, req.user.id], (checkErr, existing) => {
      if (checkErr) return res.status(500).json({ success: false, message: "Unable to send request." });
      if (existing.length && existing[0].status === "Pending") return res.status(409).json({ success: false, message: "You already have a pending request for this book." });
      db.query("INSERT INTO exchange_requests (book_id, requester_id) VALUES (?, ?)", [book_id, req.user.id], (insertErr) => {
        if (insertErr) return res.status(500).json({ success: false, message: "Unable to send request." });
        return res.status(201).json({ success: true, message: "Exchange Request Sent Successfully" });
      });
    });
  });
};

const getRequests = (req, res) => {
  const sql = `SELECT er.id, er.status, er.request_date, er.book_id, b.title, b.image, b.category,
    u.id AS requester_id, u.name AS requester, CASE WHEN er.status='Accepted' THEN u.email ELSE NULL END AS requester_email, CASE WHEN er.status='Accepted' THEN u.phone ELSE NULL END AS requester_phone, u.college AS requester_college
    FROM exchange_requests er JOIN books b ON er.book_id=b.id JOIN users u ON er.requester_id=u.id
    WHERE b.user_id=? ORDER BY er.request_date DESC`;
  db.query(sql, [req.user.id], (err, rows) => {
    if (err) return res.status(500).json({ success: false, message: "Unable to load received requests." });
    return res.status(200).json({ success: true, requests: rows });
  });
};

const getSentRequests = (req, res) => {
  const sql = `SELECT er.id, er.status, er.request_date, er.book_id, b.title, b.author, b.image, b.category,
    u.name AS owner_name, CASE WHEN er.status='Accepted' THEN u.email ELSE NULL END AS owner_email, CASE WHEN er.status='Accepted' THEN u.phone ELSE NULL END AS owner_phone, u.college AS owner_college
    FROM exchange_requests er JOIN books b ON er.book_id=b.id JOIN users u ON b.user_id=u.id
    WHERE er.requester_id=? ORDER BY er.request_date DESC`;
  db.query(sql, [req.user.id], (err, rows) => {
    if (err) return res.status(500).json({ success: false, message: "Unable to load sent requests." });
    return res.status(200).json({ success: true, requests: rows });
  });
};

const updateRequestStatus = (req, res) => {
  const { status } = req.body || {};
  if (!["Accepted", "Rejected"].includes(status)) return res.status(400).json({ success: false, message: "Choose a valid request status." });
  db.query(
    "UPDATE exchange_requests er JOIN books b ON er.book_id=b.id SET er.status=? WHERE er.id=? AND b.user_id=? AND er.status='Pending'",
    [status, req.params.id, req.user.id],
    (err, result) => {
      if (err) return res.status(500).json({ success: false, message: "Unable to update request." });
      if (!result.affectedRows) return res.status(404).json({ success: false, message: "Request not found, already handled, or not yours to manage." });
      return res.status(200).json({ success: true, message: "Request Updated Successfully" });
    }
  );
};

const cancelRequest = (req, res) => {
  db.query("DELETE FROM exchange_requests WHERE id=? AND requester_id=? AND status='Pending'", [req.params.id, req.user.id], (err, result) => {
    if (err) return res.status(500).json({ success: false, message: "Unable to cancel request." });
    if (!result.affectedRows) return res.status(404).json({ success: false, message: "Pending request not found or not yours to cancel." });
    return res.status(200).json({ success: true, message: "Request Cancelled Successfully" });
  });
};

module.exports = { sendRequest, getRequests, getSentRequests, updateRequestStatus, cancelRequest };
