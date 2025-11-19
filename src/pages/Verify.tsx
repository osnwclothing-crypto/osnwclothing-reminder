import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Loader2, MailCheck, ShieldAlert } from 'lucide-react';

const Verify = () => {
  const { user, loading, isVerified, resendVerification } = useAuth();
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (user?.email) {
      setEmail(user.email);
    }
  }, [user]);

  const handleResend = async () => {
    if (!email) {
      toast.error('Please enter a valid email address.');
      return;
    }

    setSending(true);
    const { error } = await resendVerification(email);

    if (error) {
      toast.error('Failed to resend verification email.');
    } else {
      toast.success('Verification email sent. Please check your inbox.');
    }

    setSending(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center py-12 px-4">
        <div className="container max-w-md text-center space-y-4">
          <ShieldAlert className="h-12 w-12 mx-auto text-primary" />
          <h1 className="text-3xl font-bold">Login Required</h1>
          <p className="text-muted-foreground">
            Please sign in to view your verification status.
          </p>
          <Button onClick={() => navigate('/auth')}>Go to Login</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4">
      <div className="container max-w-lg text-center space-y-6">
        {isVerified ? (
          <>
            <MailCheck className="h-16 w-16 mx-auto text-primary" />
            <h1 className="text-4xl font-bold">You're Verified</h1>
            <p className="text-muted-foreground">
              Your email has been verified successfully. You're ready to continue shopping securely.
            </p>
            <div className="flex flex-col gap-3 items-center">
              <Button onClick={() => navigate('/checkout')}>
                Continue to Checkout
              </Button>
              <Button variant="ghost" onClick={() => navigate('/shop')}>
                Browse the Collection
              </Button>
            </div>
          </>
        ) : (
          <>
            <ShieldAlert className="h-16 w-16 mx-auto text-primary" />
            <h1 className="text-4xl font-bold">Verify Your Email</h1>
            <p className="text-muted-foreground">
              A verification email was sent to <strong>{email || 'your email'}</strong>. Please check your inbox or request another link.
            </p>
            <div className="space-y-3">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button
                  className="flex-1"
                  onClick={handleResend}
                  disabled={sending}
                >
                  {sending ? 'Resending...' : 'Resend Verification Email'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="flex-1"
                  onClick={() => navigate('/auth')}
                >
                  Back to Login
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Verify;

