
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  CheckCircle2,
  Compass,
  Copy,
  Eye,
  Printer,
  RefreshCw,
  Search,
  X,
  ExternalLink,
} from "lucide-react";

import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function normalizeCertificate(item) {
  return {
    id: item.CertificateID,
    certificateCode: item.CertificateCode || "",
    recipientName: item.RecipientName || "SyntaxCraft Learner",
    courseId: item.CourseID,
    courseTitle: item.CourseTitle || "Untitled Course",
    category: item.CategoryName || "General",
    instructorName: item.InstructorName || "Not specified",
    issuedAt: item.IssuedAt,
    difficulty: item.Difficulty || "Not specified",
    duration:
      item.EstimatedDuration !== null &&
      item.EstimatedDuration !== undefined
        ? `${item.EstimatedDuration} hours`
        : "Self-paced",
  };
}

export default function MyCertificates() {
  const [certificates, setCertificates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCertificate, setSelectedCertificate] = useState(null);
  const [copiedCode, setCopiedCode] = useState("");

  const loadCertificates = useCallback(async () => {
    const token = localStorage.getItem("syntaxcraft_token");

    setIsLoading(true);
    setError("");

    if (!token) {
      setError("Please sign in to view your certificates.");
      setCertificates([]);
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/certificates/me`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "Unable to retrieve your certificates."
        );
      }

      const list = Array.isArray(data.certificates)
        ? data.certificates
        : [];

      setCertificates(list.map(normalizeCertificate));
    } catch (err) {
      setError(err.message || "Something went wrong.");
      setCertificates([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCertificates();
  }, [loadCertificates]);

  const filteredCertificates = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) return certificates;

    return certificates.filter((cert) =>
      [
        cert.courseTitle,
        cert.category,
        cert.instructorName,
        cert.certificateCode,
      ].some((value) =>
        String(value || "").toLowerCase().includes(query)
      )
    );
  }, [certificates, searchQuery]);

  const handleCopyCode = async (code) => {
    if (!code) return;

    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
    } catch {
      setError("Unable to copy the certificate code.");
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="h-8 w-52 animate-pulse rounded bg-muted" />

        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((item) => (
            <Card key={item}>
              <CardHeader>
                <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
              </CardHeader>
              <CardContent>
                <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            My Certificates
          </h1>

          <p className="text-sm text-muted-foreground">
            View and share certificates earned from completed courses.
          </p>
        </div>

        <Button asChild variant="outline">
          <Link to="/student/my-courses">
            <Compass className="mr-2 h-4 w-4" />
            My Courses
          </Link>
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
        >
          {error}

          <Button
            variant="outline"
            size="sm"
            onClick={loadCertificates}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Retry
          </Button>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Badge variant="secondary" className="w-fit gap-1.5 px-3 py-1">
          <Award className="h-3.5 w-3.5" />
          {certificates.length}{" "}
          {certificates.length === 1 ? "Certificate" : "Certificates"} Earned
        </Badge>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

          <Input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search certificates..."
            className="pl-9"
          />
        </div>
      </div>

      {filteredCertificates.length === 0 ? (
        <Card>
          <CardHeader className="text-center">
            <CardTitle>
              {certificates.length === 0
                ? "No certificates yet"
                : "No certificates found"}
            </CardTitle>

            <CardDescription>
              {certificates.length === 0
                ? "Complete an eligible course to earn a certificate."
                : "Try another search term."}
            </CardDescription>
          </CardHeader>

          <CardFooter className="justify-center">
            <Button
              asChild={certificates.length === 0}
              variant={certificates.length === 0 ? "default" : "outline"}
              onClick={
                certificates.length > 0
                  ? () => setSearchQuery("")
                  : undefined
              }
            >
              {certificates.length === 0 ? (
                <Link to="/student/my-courses">
                  Continue Learning
                </Link>
              ) : (
                "Clear Search"
              )}
            </Button>
          </CardFooter>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredCertificates.map((cert) => (
            <Card
              key={cert.id}
              className="flex flex-col justify-between border-t-4 border-t-emerald-600 shadow-sm"
            >
              <CardHeader className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline">
                    {cert.category}
                  </Badge>

                  <Badge variant="secondary">
                    <CheckCircle2 className="mr-1 h-3 w-3" />
                    Issued
                  </Badge>
                </div>

                <CardTitle className="text-lg">
                  {cert.courseTitle}
                </CardTitle>

                <CardDescription>
                  Issued {formatDate(cert.issuedAt)}
                  <br />
                  Instructor: {cert.instructorName}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-3 text-xs text-muted-foreground">
                <div className="flex items-center justify-between gap-2 rounded-md bg-muted/60 px-3 py-2 font-mono">
                  <span className="break-all">
                    ID: {cert.certificateCode}
                  </span>

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleCopyCode(cert.certificateCode)}
                  >
                    {copiedCode === cert.certificateCode ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>

                <div className="flex justify-between gap-2">
                  <span>Duration: {cert.duration}</span>
                  <span>{cert.difficulty}</span>
                </div>
              </CardContent>

              <CardFooter className="flex gap-2 border-t pt-4">
                <Button
                  className="flex-1"
                  onClick={() => setSelectedCertificate(cert)}
                >
                  <Eye className="mr-2 h-4 w-4" />
                  View Certificate
                </Button>

                {cert.certificateCode && (
                  <Button variant="outline" asChild>
                    <Link
                      to={`/verify-certificate?code=${encodeURIComponent(
                        cert.certificateCode
                      )}`}
                      title="Verify certificate"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  </Button>
                )}
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {selectedCertificate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="certificate-title"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedCertificate(null);
            }
          }}
        >
          <Card className="print-certificate w-full max-w-2xl border-2 border-emerald-600/40 shadow-xl">
            <CardHeader className="flex flex-row items-start justify-between gap-4 border-b pb-4">
              <div className="space-y-2">
                <Badge className="bg-emerald-600 text-white">
                  SyntaxCraft Certificate of Completion
                </Badge>

                <CardTitle id="certificate-title">
                  {selectedCertificate.courseTitle}
                </CardTitle>

                <CardDescription className="break-all">
                  Credential ID: {selectedCertificate.certificateCode}
                </CardDescription>
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSelectedCertificate(null)}
                aria-label="Close certificate"
                className="no-print"
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>

            <CardContent className="space-y-5 py-8 text-center">
              <Award className="mx-auto h-14 w-14 text-amber-500" />

              <p className="text-xs uppercase tracking-widest text-muted-foreground">
                This certifies that
              </p>

              <p className="text-2xl font-bold">
                {selectedCertificate.recipientName}
              </p>

              <p className="mx-auto max-w-lg text-sm leading-relaxed text-muted-foreground">
                has successfully completed the course{" "}
                <strong className="text-foreground">
                  {selectedCertificate.courseTitle}
                </strong>{" "}
                on SyntaxCraft.
              </p>

              <div className="mx-auto grid max-w-md grid-cols-2 gap-5 border-t pt-5 text-left text-xs">
                <div>
                  <p className="text-muted-foreground">Instructor</p>
                  <p className="font-medium">
                    {selectedCertificate.instructorName}
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground">Date Issued</p>
                  <p className="font-medium">
                    {formatDate(selectedCertificate.issuedAt)}
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground">Category</p>
                  <p className="font-medium">
                    {selectedCertificate.category}
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground">Certificate ID</p>
                  <p className="break-all font-medium">
                    {selectedCertificate.certificateCode}
                  </p>
                </div>
              </div>
            </CardContent>

            <CardFooter className="no-print flex flex-wrap justify-between gap-2 border-t pt-4">
              <Button
                variant="outline"
                onClick={() =>
                  handleCopyCode(selectedCertificate.certificateCode)
                }
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy ID
              </Button>

              <div className="flex gap-2">
                <Button variant="outline" onClick={handlePrint}>
                  <Printer className="mr-2 h-4 w-4" />
                  Print / Save PDF
                </Button>

                <Button onClick={() => setSelectedCertificate(null)}>
                  Done
                </Button>
              </div>
            </CardFooter>
          </Card>
        </div>
      )}

      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }

          .print-certificate,
          .print-certificate * {
            visibility: visible !important;
          }

          .print-certificate {
            position: absolute !important;
            inset: 0 !important;
            width: 100% !important;
            max-width: none !important;
            box-shadow: none !important;
            border: 2px solid #059669 !important;
          }

          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
