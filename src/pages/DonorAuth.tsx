import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Heart, Loader2, LogIn, MailCheck, UserPlus } from 'lucide-react';
import Layout from '@/components/layout/Layout';
import SEO from '@/components/seo/SEO';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

const DonorAuth = () => {
  const { user, loading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('signin');
  const [busy, setBusy] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [signInData, setSignInData] = useState({ email: '', password: '' });
  const [signUpData, setSignUpData] = useState({ email: '', password: '', confirmPassword: '' });

  const destination = (location.state as { from?: string } | null)?.from || '/donors/dashboard';

  if (!loading && user) return <Navigate to="/donors/dashboard" replace />;

  const handleSignIn = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: signInData.email.trim(),
      password: signInData.password,
    });
    setBusy(false);

    if (error) {
      toast({ title: 'Sign in failed', description: error.message, variant: 'destructive' });
      return;
    }

    toast({ title: 'Welcome back', description: 'Your donor dashboard is ready.' });
    navigate(destination, { replace: true });
  };

  const handleSignUp = async (event: React.FormEvent) => {
    event.preventDefault();
    if (signUpData.password.length < 8) {
      toast({ title: 'Password too short', description: 'Use at least 8 characters.', variant: 'destructive' });
      return;
    }
    if (signUpData.password !== signUpData.confirmPassword) {
      toast({ title: 'Passwords do not match', variant: 'destructive' });
      return;
    }

    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: signUpData.email.trim(),
      password: signUpData.password,
      options: { emailRedirectTo: `${window.location.origin}/donors/dashboard` },
    });
    setBusy(false);

    if (error) {
      toast({ title: 'Could not create your account', description: error.message, variant: 'destructive' });
      return;
    }

    if (!data.session) {
      setConfirmationSent(true);
      toast({ title: 'Confirm your email', description: 'Open the link in your email to finish creating your account.' });
      return;
    }

    toast({ title: 'Your donor account is ready' });
    navigate('/donors/dashboard', { replace: true });
  };

  const handlePasswordReset = async () => {
    const email = signInData.email.trim();
    if (!email) {
      toast({ title: 'Enter your email first', description: 'We will send a password reset link to that address.', variant: 'destructive' });
      return;
    }

    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/donors/reset-password`,
    });
    setBusy(false);

    if (error) {
      toast({ title: 'Could not send the reset email', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: 'Reset email sent', description: 'Check your inbox for a secure password reset link.' });
  };

  return (
    <Layout>
      <SEO
        title="Donor Sign In — Utu Wa Kiafrika"
        description="Sign in or create a donor account to view your donations, reports, and confirmation status."
        path="/donors/auth"
        noindex
      />
      <div className="min-h-screen bg-gradient-to-br from-utu-cream via-background to-utu-cream px-4 py-12 md:py-20">
        <div className="mx-auto max-w-md">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-utu-red/10">
              <Heart className="h-7 w-7 text-utu-red" />
            </div>
            <h1 className="mb-2 text-3xl font-bold text-utu-black font-heading">My Ubuntu Giving</h1>
            <p className="text-utu-gray">Your donations and reports, all in one private place.</p>
          </div>

          {confirmationSent && (
            <Alert className="mb-6 border-utu-green/30 bg-utu-green/5">
              <MailCheck className="h-4 w-4 text-utu-green" />
              <AlertTitle>Check your email</AlertTitle>
              <AlertDescription>Open the confirmation link, then sign in to open your donor dashboard.</AlertDescription>
            </Alert>
          )}

          <Card>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <CardHeader className="pb-3">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="signin"><LogIn className="mr-2 h-4 w-4" />Sign in</TabsTrigger>
                  <TabsTrigger value="signup"><UserPlus className="mr-2 h-4 w-4" />Create account</TabsTrigger>
                </TabsList>
              </CardHeader>

              <TabsContent value="signin">
                <form onSubmit={handleSignIn}>
                  <CardContent className="space-y-4">
                    <CardDescription>Use the email and password for your donor account.</CardDescription>
                    <div className="space-y-2">
                      <Label htmlFor="donor-signin-email">Email address</Label>
                      <Input id="donor-signin-email" type="email" autoComplete="email" required value={signInData.email}
                        onChange={(event) => setSignInData({ ...signInData, email: event.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="donor-signin-password">Password</Label>
                      <Input id="donor-signin-password" type="password" autoComplete="current-password" required value={signInData.password}
                        onChange={(event) => setSignInData({ ...signInData, password: event.target.value })} />
                    </div>
                    <Button type="submit" className="w-full" disabled={busy || loading}>
                      {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Sign in
                    </Button>
                    <Button type="button" variant="link" className="w-full" onClick={handlePasswordReset} disabled={busy}>
                      Forgot your password?
                    </Button>
                  </CardContent>
                </form>
              </TabsContent>

              <TabsContent value="signup">
                <form onSubmit={handleSignUp}>
                  <CardContent className="space-y-4">
                    <CardDescription>Create an account with your email. We will still ask for your donation details each time you give.</CardDescription>
                    <div className="space-y-2">
                      <Label htmlFor="donor-signup-email">Email address</Label>
                      <Input id="donor-signup-email" type="email" autoComplete="email" required value={signUpData.email}
                        onChange={(event) => setSignUpData({ ...signUpData, email: event.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="donor-signup-password">Password</Label>
                      <Input id="donor-signup-password" type="password" autoComplete="new-password" minLength={8} required value={signUpData.password}
                        onChange={(event) => setSignUpData({ ...signUpData, password: event.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="donor-signup-confirm">Confirm password</Label>
                      <Input id="donor-signup-confirm" type="password" autoComplete="new-password" minLength={8} required value={signUpData.confirmPassword}
                        onChange={(event) => setSignUpData({ ...signUpData, confirmPassword: event.target.value })} />
                    </div>
                    <Button type="submit" className="w-full" disabled={busy || loading}>
                      {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Create donor account
                    </Button>
                  </CardContent>
                </form>
              </TabsContent>
            </Tabs>
          </Card>
        </div>
      </div>
    </Layout>
  );
};

export default DonorAuth;
