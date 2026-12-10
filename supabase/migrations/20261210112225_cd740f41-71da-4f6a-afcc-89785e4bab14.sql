DROP POLICY "Anyone can submit a donation request" ON public.donation_requests;
CREATE POLICY "Anyone can submit a donation request" ON public.donation_requests FOR INSERT TO anon, authenticated
WITH CHECK (status = 'pending' AND provider IN ('airtel','mtn') AND amount > 0 AND amount <= 10000000
  AND length(btrim(donor_name)) BETWEEN 1 AND 200 AND length(phone) BETWEEN 9 AND 30
  AND (email IS NULL OR length(email) <= 255) AND (note IS NULL OR length(note) <= 2000) AND status_updated_at IS NULL);

DROP POLICY "Anyone can register for events" ON public.event_registrations;
CREATE POLICY "Anyone can register for events" ON public.event_registrations FOR INSERT TO anon, authenticated
WITH CHECK (status = 'registered' AND length(btrim(full_name)) BETWEEN 1 AND 200
  AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' AND length(email) <= 255
  AND (phone IS NULL OR length(phone) <= 30) AND (organization IS NULL OR length(organization) <= 200)
  AND (message IS NULL OR length(message) <= 2000));

DROP POLICY "Anyone can submit community registration" ON public.community_registrations;
CREATE POLICY "Anyone can submit community registration" ON public.community_registrations FOR INSERT TO anon, authenticated
WITH CHECK (status = 'pending' AND length(btrim(full_name)) BETWEEN 1 AND 200
  AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' AND length(email) <= 255
  AND length(btrim(country)) BETWEEN 1 AND 100 AND length(btrim(city)) BETWEEN 1 AND 100
  AND length(registration_type) <= 50 AND (phone IS NULL OR length(phone) <= 30)
  AND (business_type IS NULL OR length(business_type) <= 200) AND (message IS NULL OR length(message) <= 2000));

DROP POLICY "Anyone can subscribe to newsletter" ON public.newsletter_subscribers;
CREATE POLICY "Anyone can subscribe to newsletter" ON public.newsletter_subscribers FOR INSERT TO anon, authenticated
WITH CHECK (status = 'active' AND unsubscribed_at IS NULL
  AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' AND length(email) <= 255);

DROP POLICY "Anyone can submit contact form" ON public.contact_submissions;
CREATE POLICY "Anyone can submit contact form" ON public.contact_submissions FOR INSERT TO anon, authenticated
WITH CHECK (status = 'new' AND length(btrim(name)) BETWEEN 1 AND 200
  AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' AND length(email) <= 255
  AND (phone IS NULL OR length(phone) <= 30) AND (subject IS NULL OR length(subject) <= 300)
  AND length(btrim(message)) BETWEEN 1 AND 5000);