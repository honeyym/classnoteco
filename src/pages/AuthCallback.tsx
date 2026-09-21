import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import ClassNoteLogo from '@/components/ClassNoteLogo';
import { Button } from '@/components/ui/button';

export default function AuthCallback() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const search = new URLSearchParams(window.location.search);
    const errDesc = hash.get('error_description') || search.get('error_description');
    if (errDesc) {
      setError(errDesc);
      return;
    }

    const finish = async () => {
      // Handle PKCE style links (?code=...)
      const code = search.get('code');
      if (code) {
        const { error: exErr } = await supabase.auth.exchangeCodeForSession(code);
        if (exErr && !cancelled) {
          setError(exErr.message);
          return;
        }
      }

      // Give the client a moment to parse hash tokens
      for (let i = 0; i < 20; i++) {
        const { data } = await supabase.auth.getSession();
        if (data.session) {
          if (!cancelled) {
            window.history.replaceState(null, '', '/auth/callback');
            navigate('/dashboard', { replace: true });
          }
          return;
        }
        await new Promise((r) => setTimeout(r, 150));
      }

      if (!cancelled) {
        setError('This link is invalid or has expired. Please request a new verification email.');
      }
    };

    finish();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  return (
    <div className="min-h-screen gradient-subtle flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm text-center space-y-6 animate-fade-in">
        <div className="flex justify-center">
          <ClassNoteLogo size="md" />
        </div>
        {error ? (
          <>
            <h1 className="text-xl font-display font-bold">Verification failed</h1>
            <p className="text-sm text-muted-foreground">{error}</p>
            <Link to="/login">
              <Button className="w-full h-11 rounded-xl">Back to sign in</Button>
            </Link>
          </>
        ) : (
          <p className="animate-pulse-soft text-primary font-medium">Confirming your email...</p>
        )}
      </div>
    </div>
  );
}
