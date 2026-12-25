
import { useCallback, useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  Award,
  CheckCircle2,
  Search,
  XCircle,
  ArrowLeft,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

export default function VerifyCertificate() {
  const [searchParams] = useSearchParams();

  const [certificateCode, setCertificateCode] = useState("");
  const [certificate, setCertificate] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [checked, setChecked] = useState(false);

  const verifyCertificate = useCallback(async (code) => {
    const cleanCode = code.trim();

    if (!cleanCode) {
      setMessage("Please enter a certificate code.");
      setCertificate(null);
      setChecked(false);
      return;
    }

    try {
      setLoading(true);
      setMessage("");
      setCertificate(null);
      setChecked(false);

      const response = await fetch(
        `${API_BASE_URL}/certificates/verify/${encodeURIComponent(cleanCode)}`
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Verification failed.");
      }

      setChecked(true);

      if (data.valid && data.certificate) {
        setCertificate(data.certificate);
      } else {
        setMessage(data.message || "This certificate is not valid.");
      }
    } catch (error) {
      setChecked(true);
      setMessage(error.message || "Unable to verify certificate.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const codeFromUrl = searchParams.get("code");

    if (codeFromUrl) {
      setCertificateCode(codeFromUrl);
      verifyCertificate(codeFromUrl);
    }
  }, [searchParams, verifyCertificate]);

  const handleVerify = (e) => {
    e.preventDefault();
    verifyCertificate(certificateCode);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <Award className="h-8 w-8 text-primary" />
        </div>

        <h1 className="text-3xl font-bold">
          Verify Certificate
        </h1>

        <p className="mt-2 text-muted-foreground">
          Enter a certificate code to confirm its authenticity.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Certificate Verification</CardTitle>
          <CardDescription>
            Enter the unique certificate code printed on the certificate.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleVerify} className="space-y-4">
            <Input
              value={certificateCode}
              onChange={(e) => setCertificateCode(e.target.value)}
              placeholder="Example: CERT-C5-U12-XXXXXXXXXX"
              aria-label="Certificate code"
            />

            <Button
              type="submit"
              className="w-full"
              disabled={loading}
            >
              <Search className="mr-2 h-4 w-4" />
              {loading ? "Verifying..." : "Verify Certificate"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {loading && (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Checking certificate authenticity...
        </p>
      )}

      {checked && certificate && (
        <Card className="mt-6 border-green-500/40">
          <CardContent className="space-y-4 p-6">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-8 w-8 text-green-600" />

              <div>
                <h2 className="text-xl font-bold text-green-700">
                  Certificate Verified
                </h2>

                <p className="text-sm text-muted-foreground">
                  This certificate is authentic.
                </p>
              </div>
            </div>

            <div className="space-y-2 rounded-lg bg-muted p-4">
              <p>
                <strong>Recipient:</strong>{" "}
                {certificate.RecipientName || "Not available"}
              </p>

              <p>
                <strong>Course:</strong>{" "}
                {certificate.CourseTitle || "Not available"}
              </p>

              <p>
                <strong>Certificate Code:</strong>{" "}
                {certificate.CertificateCode || certificateCode}
              </p>

              <p>
                <strong>Issue Date:</strong>{" "}
                {certificate.IssuedAt
                  ? new Date(certificate.IssuedAt).toLocaleDateString()
                  : "Not available"}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {checked && !certificate && message && (
        <Card className="mt-6 border-destructive/40">
          <CardContent className="flex items-center gap-3 p-6">
            <XCircle className="h-8 w-8 text-destructive" />

            <div>
              <h2 className="font-bold">Verification Failed</h2>
              <p className="text-sm text-muted-foreground">
                {message}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="mt-8 text-center">
        <Button variant="outline" asChild>
          <Link to="/courses">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Courses
          </Link>
        </Button>
      </div>
    </div>
  );
}
