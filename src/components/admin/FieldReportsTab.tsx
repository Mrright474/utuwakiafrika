import React, { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, ClipboardList, Download, RefreshCw, MapPin } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { exportToCSV } from '@/utils/exportData';

const FieldReportsTab: React.FC = () => {
  const qc = useQueryClient();
  const { data: reports = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ['admin-field-reports'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('unp_field_reports')
        .select('*')
        .order('report_date', { ascending: false })
        .limit(1000);
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel(`admin-field-reports-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'unp_field_reports' },
        () => qc.invalidateQueries({ queryKey: ['admin-field-reports'] }))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [qc]);

  const exportCsv = () =>
    exportToCSV(reports as any[], [
      { key: 'report_date', label: 'Date' }, { key: 'title', label: 'Title' },
      { key: 'submitted_by', label: 'Submitted by' }, { key: 'district', label: 'District' },
      { key: 'village', label: 'Village' }, { key: 'latitude', label: 'Latitude' },
      { key: 'longitude', label: 'Longitude' }, { key: 'findings', label: 'Findings' },
      { key: 'challenges', label: 'Challenges' }, { key: 'recommendations', label: 'Recommendations' },
      { key: 'created_at', label: 'Saved at' },
    ] as any, 'field-reports');

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2"><ClipboardList className="h-5 w-5" /> Field Reports</CardTitle>
          <CardDescription>{reports.length} report(s) submitted by staff from the field.</CardDescription>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`mr-1 h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} /> Refresh
          </Button>
          <Button size="sm" onClick={exportCsv} disabled={!reports.length}>
            <Download className="mr-1 h-4 w-4" /> Export CSV
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin" /></div>
        ) : reports.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">No field reports yet. Reports submitted from the staff platform appear here.</p>
        ) : (
          <div className="space-y-3">
            {reports.map((r) => (
              <div key={r.id} className="rounded-lg border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold">{r.title}</h3>
                  <Badge variant="secondary">{r.report_date}</Badge>
                </div>
                <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                  <MapPin className="h-3 w-3" />
                  {[r.village, r.district].filter(Boolean).join(', ') || 'No location'}
                  {r.latitude != null && r.longitude != null && ` (${Number(r.latitude).toFixed(4)}, ${Number(r.longitude).toFixed(4)})`}
                  {r.submitted_by && ` · by ${r.submitted_by}`}
                </p>
                {r.findings && <p className="mt-2 text-sm"><strong>Findings:</strong> {r.findings}</p>}
                {r.challenges && <p className="mt-1 text-sm"><strong>Challenges:</strong> {r.challenges}</p>}
                {r.recommendations && <p className="mt-1 text-sm"><strong>Recommendations:</strong> {r.recommendations}</p>}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default FieldReportsTab;
