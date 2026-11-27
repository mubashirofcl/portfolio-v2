const express = require("express");

const { testRetrieval } = require("../controllers/retrieval.controller");

const router = express.Router();

router.post("/test", testRetrieval);

module.exports = router;
