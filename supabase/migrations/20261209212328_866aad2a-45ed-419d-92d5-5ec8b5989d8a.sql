DROP POLICY "admins read unp_field_reports" ON public.unp_field_reports;
DROP POLICY "staff read unp_field_reports" ON public.unp_field_reports;
CREATE POLICY "staff or admins read unp_field_reports" ON public.unp_field_reports FOR SELECT TO authenticated USING (public.unp_is_approved((select auth.uid())) OR public.has_role((select auth.uid()), 'admin'));