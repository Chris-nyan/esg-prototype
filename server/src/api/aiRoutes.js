const express = require("express");
const { suggestTopics } = require("../controllers/aiController");

const router = express.Router();

router.post("/suggest-topics", suggestTopics);

module.exports = router;