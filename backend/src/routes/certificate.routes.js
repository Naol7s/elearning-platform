const express = require("express");
const router = express.Router({ mergeParams: true });

const { authorization } = require("../middlewares/auth.middleware");

const {
  issueOrGetCourseCertificate,
  getMyCertificates,
  verifyCertificateCode,
} = require("../controllers/certificate.controller");

// Get all certificates for the logged-in student
router.get("/me", authorization, getMyCertificates);

// Issue or retrieve a certificate for one course
router.post("/", authorization, issueOrGetCourseCertificate);

// Public certificate verification
router.get("/verify/:certificateCode", verifyCertificateCode);

module.exports = router;