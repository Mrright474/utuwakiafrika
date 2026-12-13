import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, Loader2 } from 'lucide-react';
import Layout from '@/components/layout/Layout';
import SEO from '@/components/seo/SEO';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

const DonorResetPassword = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [validLink, setValidLink] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const hasRecoveryType = hash.get('type') === 'recovery';
    const hasRecoveryCode = new URLSearchParams(window.location.search).has('code');
    setValidLink(hasRecoveryType || hasRecoveryCode);

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setValidLink(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (password.length < 8) {
      toast({ title: 'Password too short', description: 'Use at least 8 characters.', variant: 'destructive' });
      return;
    }
    if (password !== confirmPassword) {
      toast({ title: 'Passwords do not match', variant: 'destructive' });
      return;
    }

    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);

    if (error) {
      toast({ title: 'Could not update your password', description: error.message, variant: 'destructive' });
      return;
    }

    toast({ title: 'Password updated', description: 'Your new password is ready to use.' });
    navigate('/donors/dashboard', { replace: true });
  };

  return (
    <Layout>
      <SEO title="Reset Donor Password — Utu Wa Kiafrika" description="Choose a new password for your donor account." path="/donors/reset-password" noindex />
      <div className="flex min-h-[70vh] items-center justify-center bg-utu-cream px-4 py-12">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <KeyRound className="mx-auto mb-2 h-8 w-8 text-utu-red" />
            <CardTitle>Choose a new password</CardTitle>
            <CardDescription>This updates the password for your donor account.</CardDescription>
          </CardHeader>
          <CardContent>
            {validLink ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="new-donor-password">New password</Label>
                  <Input id="new-donor-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-donor-password">Confirm new password</Label>
                  <Input id="confirm-donor-password" type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Update password
                </Button>
              </form>
            ) : (
              <Alert variant="destructive">
                <AlertTitle>Reset link not recognised</AlertTitle>
                <AlertDescription>
                  Open the full link from your reset email, or request a new one.
                  <Button asChild variant="link" className="mt-2 h-auto p-0"><Link to="/donors/auth">Back to donor sign in</Link></Button>
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default DonorResetPassword;
