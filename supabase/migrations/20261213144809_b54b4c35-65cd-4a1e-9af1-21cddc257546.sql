ALTER TABLE public.donation_requests
  ADD COLUMN donor_id uuid;

CREATE INDEX donation_requests_donor_id_idx
  ON public.donation_requests (donor_id);

DROP POLICY "Anyone can submit a donation request" ON public.donation_requests;

CREATE POLICY "Anyone can submit a donation request"
ON public.donation_requests
FOR INSERT
TO anon, authenticated
WITH CHECK (
  status = 'pending'
  AND provider IN ('airtel', 'mtn')
  AND amount > 0
  AND amount <= 10000000
  AND length(btrim(donor_name)) BETWEEN 1 AND 200
  AND length(phone) BETWEEN 9 AND 30
  AND (email IS NULL OR length(email) <= 255)
  AND (note IS NULL OR length(note) <= 2000)
  AND status_updated_at IS NULL
  AND (
    (auth.uid() IS NULL AND donor_id IS NULL)
    OR (auth.uid() IS NOT NULL AND donor_id = auth.uid())
  )
);

CREATE POLICY "Donors can view their own donation requests"
ON public.donation_requests
FOR SELECT
TO authenticated
USING (donor_id = (SELECT auth.uid()));

CREATE TABLE public.donor_reports (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  donor_id uuid NOT NULL,
  title text NOT NULL,
  details text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT donor_reports_title_length CHECK (length(btrim(title)) BETWEEN 1 AND 200),
  CONSTRAINT donor_reports_details_length CHECK (length(btrim(details)) BETWEEN 1 AND 5000),
  CONSTRAINT donor_reports_status_valid CHECK (status IN ('pending', 'reviewed', 'resolved'))
);

GRANT SELECT, INSERT ON public.donor_reports TO authenticated;
GRANT ALL ON public.donor_reports TO service_role;

ALTER TABLE public.donor_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Donors can view their own reports"
ON public.donor_reports
FOR SELECT
TO authenticated
USING (donor_id = (SELECT auth.uid()));

CREATE POLICY "Donors can submit their own reports"
ON public.donor_reports
FOR INSERT
TO authenticated
WITH CHECK (
  donor_id = (SELECT auth.uid())
  AND status = 'pending'
);

CREATE POLICY "Admins can view donor reports"
ON public.donor_reports
FOR SELECT
TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE POLICY "Admins can update donor reports"
ON public.donor_reports
FOR UPDATE
TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')))
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE INDEX donor_reports_donor_id_idx
  ON public.donor_reports (donor_id);

CREATE TRIGGER update_donor_reports_updated_at
BEFORE UPDATE ON public.donor_reports
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

ALTER PUBLICATION supabase_realtime ADD TABLE public.donor_reports;