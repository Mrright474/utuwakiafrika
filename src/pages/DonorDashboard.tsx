import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ClipboardList, Clock3, FilePlus2, HandCoins, Loader2, LogOut, RefreshCw } from 'lucide-react';
import Layout from '@/components/layout/Layout';
import SEO from '@/components/seo/SEO';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

const providerLabels: Record<string, string> = { airtel: 'Airtel Money', mtn: 'MTN MoMo' };

const formatMoney = (amount: number, currency = 'UGX') =>
  `${currency} ${Number(amount).toLocaleString('en-UG', { maximumFractionDigits: 0 })}`;

const formatDate = (value: string) => new Date(value).toLocaleString('en-UG', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const DonorDashboard = () => {
  const { user, loading: authLoading, signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [reportOpen, setReportOpen] = useState(false);
  const [reportTitle, setReportTitle] = useState('');
  const [reportDetails, setReportDetails] = useState('');

  const donationsQuery = useQuery({
    queryKey: ['donor-donations', user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) throw new Error('Please sign in again.');
      const { data, error } = await supabase
        .from('donation_requests')
        .select('id, amount, currency, provider, note, status, created_at, status_updated_at')
        .eq('donor_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const reportsQuery = useQuery({
    queryKey: ['donor-reports', user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) throw new Error('Please sign in again.');
      const { data, error } = await supabase
        .from('donor_reports')
        .select('id, title, details, status, created_at, updated_at')
        .eq('donor_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (!user) return;
    const suffix = `${user.id}-${Math.random().toString(36).slice(2)}`;
    const donationsChannel = supabase
      .channel(`donor-donations-${suffix}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'donation_requests', filter: `donor_id=eq.${user.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['donor-donations', user.id] }))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'donation_requests', filter: `donor_id=eq.${user.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['donor-donations', user.id] }))
      .subscribe();
    const reportsChannel = supabase
      .channel(`donor-reports-${suffix}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'donor_reports', filter: `donor_id=eq.${user.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['donor-reports', user.id] }))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'donor_reports', filter: `donor_id=eq.${user.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['donor-reports', user.id] }))
      .subscribe();

    return () => {
      supabase.removeChannel(donationsChannel);
      supabase.removeChannel(reportsChannel);
    };
  }, [user, queryClient]);

  const submitReport = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Please sign in again.');
      const { error } = await supabase.from('donor_reports').insert({
        donor_id: user.id,
        title: reportTitle.trim(),
        details: reportDetails.trim(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setReportTitle('');
      setReportDetails('');
      setReportOpen(false);
      queryClient.invalidateQueries({ queryKey: ['donor-reports', user?.id] });
      toast({ title: 'Report submitted', description: 'You can follow its review status on this page.' });
    },
    onError: () => toast({ title: 'Could not submit your report', description: 'Please try again.', variant: 'destructive' }),
  });

  const donations = donationsQuery.data ?? [];
  const reports = reportsQuery.data ?? [];
  const confirmedTotal = donations
    .filter((donation) => donation.status === 'confirmed')
    .reduce((total, donation) => total + Number(donation.amount), 0);
  const pendingCount = donations.filter((donation) => donation.status === 'pending').length;

  const refresh = () => {
    void donationsQuery.refetch();
    void reportsQuery.refetch();
  };

  const handleSignOut = async () => {
    const { error } = await signOut();
    if (error) {
      toast({ title: 'Could not sign out', variant: 'destructive' });
      return;
    }
    navigate('/donors/auth', { replace: true });
  };

  return (
    <Layout>
      <SEO title="My Donor Dashboard — Utu Wa Kiafrika" description="View your donations, donor reports, and confirmation status." path="/donors/dashboard" noindex />
      <div className="min-h-screen bg-gradient-to-br from-utu-cream via-background to-utu-cream py-10 md:py-16">
        <div className="container mx-auto max-w-6xl px-4">
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h1 className="text-3xl font-bold text-utu-black font-heading md:text-4xl">My donor dashboard</h1>
              <p className="mt-2 text-utu-gray">Signed in as {user?.email}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={refresh} disabled={donationsQuery.isFetching || reportsQuery.isFetching}>
                <RefreshCw className={`mr-2 h-4 w-4 ${donationsQuery.isFetching || reportsQuery.isFetching ? 'animate-spin' : ''}`} />Refresh
              </Button>
              <Button variant="outline" onClick={handleSignOut}><LogOut className="mr-2 h-4 w-4" />Sign out</Button>
              <Button asChild><Link to="/donate"><HandCoins className="mr-2 h-4 w-4" />Make a donation</Link></Button>
            </div>
          </div>

          <div className="mb-8 grid gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader className="pb-2"><CardDescription>Confirmed giving</CardDescription><CardTitle className="text-2xl">{formatMoney(confirmedTotal)}</CardTitle></CardHeader>
              <CardContent className="flex items-center text-sm text-muted-foreground"><CheckCircle2 className="mr-2 h-4 w-4 text-utu-green" />Confirmed donations only</CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardDescription>Awaiting confirmation</CardDescription><CardTitle className="text-2xl">{pendingCount}</CardTitle></CardHeader>
              <CardContent className="flex items-center text-sm text-muted-foreground"><Clock3 className="mr-2 h-4 w-4 text-utu-gold" />Donations being reviewed</CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardDescription>Submitted reports</CardDescription><CardTitle className="text-2xl">{reports.length}</CardTitle></CardHeader>
              <CardContent className="flex items-center text-sm text-muted-foreground"><ClipboardList className="mr-2 h-4 w-4 text-utu-red" />Reports from your account</CardContent>
            </Card>
          </div>

          {(donationsQuery.error || reportsQuery.error) && (
            <Alert variant="destructive" className="mb-6">
              <AlertTitle>Some records could not load</AlertTitle>
              <AlertDescription>Please use Refresh to try again.</AlertDescription>
            </Alert>
          )}

          <Tabs defaultValue="donations">
            <TabsList className="mb-6 grid w-full max-w-md grid-cols-2">
              <TabsTrigger value="donations">Donations ({donations.length})</TabsTrigger>
              <TabsTrigger value="reports">Reports ({reports.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="donations">
              <Card>
                <CardHeader>
                  <CardTitle>My donations</CardTitle>
                  <CardDescription>Only donations submitted while signed in to this account appear here. Confirmation status updates automatically.</CardDescription>
                </CardHeader>
                <CardContent>
                  {authLoading || donationsQuery.isLoading ? (
                    <div className="flex justify-center py-12"><Loader2 className="h-7 w-7 animate-spin text-utu-red" /></div>
                  ) : donations.length === 0 ? (
                    <div className="py-12 text-center">
                      <HandCoins className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
                      <h3 className="mb-2 font-semibold">No donations linked to this account yet</h3>
                      <p className="mx-auto mb-5 max-w-md text-sm text-muted-foreground">Stay signed in when you submit the donation details form so your gift appears here.</p>
                      <Button asChild><Link to="/donate">Make a donation</Link></Button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {donations.map((donation) => (
                        <div key={donation.id} className="rounded-lg border p-4">
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold">{providerLabels[donation.provider] ?? donation.provider}</span>
                                <Badge variant={donation.status === 'confirmed' ? 'default' : donation.status === 'rejected' ? 'destructive' : 'secondary'}>
                                  {donation.status}
                                </Badge>
                              </div>
                              <p className="mt-2 text-sm text-muted-foreground">Submitted {formatDate(donation.created_at)}</p>
                              {donation.status_updated_at && <p className="mt-1 text-sm text-muted-foreground">Status updated {formatDate(donation.status_updated_at)}</p>}
                              {donation.note && <p className="mt-3 text-sm italic">“{donation.note}”</p>}
                            </div>
                            <p className="text-xl font-bold">{formatMoney(donation.amount, donation.currency)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="reports">
              <Card>
                <CardHeader className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <CardTitle>My reports</CardTitle>
                    <CardDescription>Send a question or report about your giving and follow its review status.</CardDescription>
                  </div>
                  <Button onClick={() => setReportOpen(true)}><FilePlus2 className="mr-2 h-4 w-4" />Submit a report</Button>
                </CardHeader>
                <CardContent>
                  {authLoading || reportsQuery.isLoading ? (
                    <div className="flex justify-center py-12"><Loader2 className="h-7 w-7 animate-spin text-utu-red" /></div>
                  ) : reports.length === 0 ? (
                    <div className="py-12 text-center">
                      <ClipboardList className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
                      <h3 className="mb-2 font-semibold">No reports submitted yet</h3>
                      <p className="text-sm text-muted-foreground">Use “Submit a report” to send one from this account.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {reports.map((report) => (
                        <article key={report.id} className="rounded-lg border p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="font-semibold">{report.title}</h3>
                            <Badge variant={report.status === 'resolved' ? 'default' : report.status === 'pending' ? 'secondary' : 'outline'}>{report.status}</Badge>
                          </div>
                          <p className="mt-3 whitespace-pre-wrap text-sm">{report.details}</p>
                          <p className="mt-3 text-xs text-muted-foreground">Submitted {formatDate(report.created_at)} · Last updated {formatDate(report.updated_at)}</p>
                        </article>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit a donor report</DialogTitle>
            <DialogDescription>Share a question, concern, or report about your donation. It starts as pending until reviewed.</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); submitReport.mutate(); }}>
            <div className="space-y-2">
              <Label htmlFor="donor-report-title">Title</Label>
              <Input id="donor-report-title" required minLength={1} maxLength={200} value={reportTitle} onChange={(event) => setReportTitle(event.target.value)} placeholder="What is this report about?" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="donor-report-details">Details</Label>
              <Textarea id="donor-report-details" required minLength={1} maxLength={5000} rows={6} value={reportDetails} onChange={(event) => setReportDetails(event.target.value)} placeholder="Include any details that will help our team review your report." />
            </div>
            <Button type="submit" className="w-full" disabled={submitReport.isPending || !reportTitle.trim() || !reportDetails.trim()}>
              {submitReport.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Submit report
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </Layout>
  );
};

export default DonorDashboard;
