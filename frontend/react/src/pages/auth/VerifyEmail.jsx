
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Mail,
  RefreshCw,
} from 'lucide-react';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5500/api';

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();

  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState(
    'Verifying your email address...'
  );

  const [email, setEmail] = useState('');
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [resendError, setResendError] = useState(false);

  useEffect(() => {
    const token = searchParams.get('token');

    if (!token) {
      setStatus('error');
      setMessage('The verification link is missing its token.');
      return;
    }

    const verifyEmailAddress = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/auth/verify-email?token=${encodeURIComponent(token)}`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || 'Email verification failed.'
          );
        }

        setStatus('success');
        setMessage(
          data.message ||
            'Your email address has been verified successfully.'
        );
      } catch (error) {
        setStatus('error');
        setMessage(
          error.message || 'Unable to verify your email address.'
        );
      }
    };

    verifyEmailAddress();
  }, [searchParams]);

  const handleResendVerification = async (event) => {
    event.preventDefault();

    setResendMessage('');
    setResendError(false);

    if (!email.trim()) {
      setResendError(true);
      setResendMessage('Please enter your email address.');
      return;
    }

    setResendLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/auth/resend-verification`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            Email: email.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || 'Unable to process your request.'
        );
      }

      setResendMessage(
        data.message ||
          'If an unverified account exists with that email address, a new verification link will be sent.'
      );
    } catch (error) {
      setResendError(true);
      setResendMessage(
        error.message || 'Unable to send a verification email.'
      );
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10">
      <Card className="w-full max-w-md border-slate-800 bg-slate-900 text-white shadow-xl">
        <CardHeader className="items-center text-center">
          {status === 'loading' && (
            <Loader2 className="h-14 w-14 animate-spin text-blue-400" />
          )}

          {status === 'success' && (
            <CheckCircle2 className="h-14 w-14 text-green-500" />
          )}

          {status === 'error' && (
            <XCircle className="h-14 w-14 text-red-500" />
          )}

          <CardTitle className="mt-4 text-2xl">
            {status === 'loading' && 'Verifying Email'}
            {status === 'success' && 'Email Verified!'}
            {status === 'error' && 'Verification Failed'}
          </CardTitle>

          <CardDescription className="text-slate-400">
            {status === 'loading' &&
              'Please wait while we verify your email.'}

            {status === 'success' &&
              'Your SyntaxCraft account email is confirmed.'}

            {status === 'error' &&
              'We could not complete email verification.'}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 text-center">
          <p className="text-sm leading-6 text-slate-300">
            {message}
          </p>

          {status === 'success' && (
            <Button
              asChild
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              <Link to="/login">
                <Mail className="mr-2 h-4 w-4" />
                Continue to Login
              </Link>
            </Button>
          )}

          {status === 'error' && (
            <>
              <form
                onSubmit={handleResendVerification}
                className="space-y-4 text-left"
              >
                <div className="space-y-2">
                  <label
                    htmlFor="verification-email"
                    className="text-sm font-medium text-slate-200"
                  >
                    Email Address
                  </label>

                  <Input
                    id="verification-email"
                    type="email"
                    placeholder="Enter your registered email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setResendMessage('');
                      setResendError(false);
                    }}
                    required
                    className="border-slate-700 bg-slate-800 text-white placeholder:text-slate-500"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={resendLoading}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  {resendLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Resend Verification Email
                    </>
                  )}
                </Button>
              </form>

              {resendMessage && (
                <p
                  className={`text-sm leading-6 ${
                    resendError
                      ? 'text-red-400'
                      : 'text-green-400'
                  }`}
                >
                  {resendMessage}
                </p>
              )}

              <Button
                asChild
                variant="outline"
                className="w-full border-slate-700 text-slate-200 hover:bg-slate-800"
              >
                <Link to="/login">Back to Login</Link>
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default VerifyEmail;
