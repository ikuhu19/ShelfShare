const express = require("express");
const router = express.Router();
const { authenticate } = require("../middleware/auth");
const { sendRequest, getRequests, getSentRequests, updateRequestStatus, cancelRequest } = require("../controllers/requestController");

router.use(authenticate);
router.post("/send", sendRequest);
router.get("/sent", getSentRequests);
router.get("/", getRequests);
router.put("/:id", updateRequestStatus);
router.delete("/:id", cancelRequest);

module.exports = router;
