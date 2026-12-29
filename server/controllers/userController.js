const db = require("../config/db");
const bcrypt = require("bcrypt");
const { createToken } = require("../middleware/auth");

const registerUser = async (req, res) => {
  try {
    const { name, email, password, phone, college } = req.body || {};
    if (typeof name !== "string" || !name.trim() ||
        typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        typeof password !== "string" || password.length < 8) {
      return res.status(400).json({ success: false, message: "Enter a valid name and email, and a password of at least 8 characters." });
    }

    db.query("SELECT id FROM users WHERE email = ?", [email.trim().toLowerCase()], async (err, rows) => {
      if (err) return res.status(500).json({ success: false, message: "Unable to register right now." });
      if (rows.length) return res.status(409).json({ success: false, message: "Email already exists." });

      try {
        const hashedPassword = await bcrypt.hash(password, 12);
        db.query(
          "INSERT INTO users (name, email, password, phone, college) VALUES (?, ?, ?, ?, ?)",
          [name.trim(), email.trim().toLowerCase(), hashedPassword,
            typeof phone === "string" ? phone.trim() : "",
            typeof college === "string" ? college.trim() : ""],
          (insertErr) => {
            if (insertErr) return res.status(500).json({ success: false, message: "Unable to create your account." });
            return res.status(201).json({ success: true, message: "User Registered Successfully!" });
          }
        );
      } catch (hashError) {
        return res.status(500).json({ success: false, message: "Unable to register right now." });
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to register right now." });
  }
};

const loginUser = (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
    return res.status(400).json({ success: false, message: "Email and password are required." });
  }

  db.query("SELECT * FROM users WHERE email = ?", [email.trim().toLowerCase()], async (err, rows) => {
    if (err) return res.status(500).json({ success: false, message: "Unable to log in right now." });
    if (!rows.length) return res.status(401).json({ success: false, message: "Invalid email or password." });

    try {
      const user = rows[0];
      const matches = await bcrypt.compare(password, user.password);
      if (!matches) return res.status(401).json({ success: false, message: "Invalid email or password." });

      const token = createToken(user.id);
      return res.status(200).json({
        success: true,
        message: "Login Successful",
        token,
        user: { id: user.id, name: user.name, email: user.email, phone: user.phone, college: user.college }
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: "Unable to log in right now." });
    }
  });
};

module.exports = { registerUser, loginUser };
