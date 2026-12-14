"""Donor UI regression tests with isolated Supabase responses, not live auth/RLS verification.
Run: python3 tests/donor_dashboard_test.py
"""
import asyncio
import json
import time
from pathlib import Path
from playwright.async_api import async_playwright

UID = '11111111-1111-4111-8111-111111111111'
USER = {'id': UID, 'aud': 'authenticated', 'role': 'authenticated', 'email': 'donor@example.org', 'app_metadata': {'provider': 'email', 'providers': ['email']}, 'user_metadata': {}, 'created_at': '2026-12-13T14:00:00Z'}

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context()
        page = await context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        donations = [{'id': 'd1', 'amount': 50000, 'currency': 'UGX', 'provider': 'airtel', 'note': None, 'status': 'confirmed', 'created_at': '2026-12-10T10:00:00Z', 'status_updated_at': None}, {'id': 'd2', 'amount': 25000, 'currency': 'UGX', 'provider': 'mtn', 'note': None, 'status': 'confirmed', 'created_at': '2026-12-10T10:00:00Z', 'status_updated_at': None}, {'id': 'd3', 'amount': 10000, 'currency': 'UGX', 'provider': 'mtn', 'note': None, 'status': 'pending', 'created_at': '2026-12-10T10:00:00Z', 'status_updated_at': None}]
        reports = []
        donation_posts = []
        report_posts = []
        query_urls = []

        async def user_api(route):
            await route.fulfill(status=200, content_type='application/json', body=json.dumps(USER))

        async def donation_api(route):
            if route.request.method == 'POST':
                donation_posts.append(route.request.post_data_json)
                await route.fulfill(status=201, content_type='application/json', body='')
            else:
                query_urls.append(route.request.url)
                await route.fulfill(status=200, content_type='application/json', body=json.dumps(donations))

        async def reports_api(route):
            if route.request.method == 'POST':
                data = route.request.post_data_json
                report_posts.append(data)
                reports.append({**data, 'id': 'r1', 'status': 'pending', 'created_at': '2026-12-13T14:55:00Z', 'updated_at': '2026-12-13T14:55:00Z'})
                await route.fulfill(status=201, content_type='application/json', body='')
            else:
                query_urls.append(route.request.url)
                await route.fulfill(status=200, content_type='application/json', body=json.dumps(reports))

        await page.route('**/auth/v1/user**', user_api)
        await page.route('**/rest/v1/donation_requests**', donation_api)
        await page.route('**/rest/v1/donor_reports**', reports_api)
        await page.goto('http://localhost:8080/donors/auth', wait_until='domcontentloaded')
        session = {'access_token': 'sample-only-token', 'token_type': 'bearer', 'expires_in': 3600, 'expires_at': int(time.time()) + 3600, 'refresh_token': 'sample-only-refresh', 'user': USER}
        await page.evaluate('([key,value]) => localStorage.setItem(key,value)', ['sb-ipwrabxuomdxlrmizbdz-auth-token', json.dumps(session)])
        await page.goto('http://localhost:8080/donors/dashboard', wait_until='networkidle')
        await page.get_by_role('heading', name='My donor dashboard').wait_for()
        assert await page.get_by_text('UGX 75,000', exact=True).count() == 1, 'Only confirmed donations contribute to total'
        assert query_urls and all('donor_id=eq.' + UID in url for url in query_urls), 'Each list must request only the current donor records'
        await page.screenshot(path='/tmp/browser/donor-dashboard/dashboard.png')
        await page.get_by_role('tab', name='Reports (0)').click()
        await page.get_by_role('button', name='Submit a report').click()
        dialog = page.get_by_role('dialog')
        await dialog.get_by_label('Title', exact=True).fill('Donation receipt follow-up')
        await dialog.get_by_label('Details', exact=True).fill('Please send the receipt for my Airtel donation.')
        await dialog.get_by_role('button', name='Submit report', exact=True).click()
        await page.get_by_text('Donation receipt follow-up', exact=True).wait_for()
        assert report_posts[0]['donor_id'] == UID, 'Report submission belongs to current donor'
        await page.screenshot(path='/tmp/browser/donor-dashboard/report.png')
        await page.goto('http://localhost:8080/donate', wait_until='networkidle')
        await page.get_by_role('button', name='Tap to Donate UGX 50,000').first.click()
        dialog = page.get_by_role('dialog')
        await dialog.get_by_label('Full name', exact=True).fill('Test Donor')
        await dialog.get_by_label('Phone number', exact=True).fill('0700123456')
        await dialog.get_by_role('button', name='Continue to Airtel Money').click()
        await page.get_by_text('Thank you, Test', exact=True).wait_for()
        assert donation_posts[0]['donor_id'] == UID, 'Donation submission belongs to current donor'
        assert donation_posts[0]['amount'] == 50000 and donation_posts[0]['provider'] == 'airtel'
        await page.set_viewport_size({'width': 390, 'height': 844})
        await page.goto('http://localhost:8080/donors/dashboard', wait_until='networkidle')
        await page.get_by_role('heading', name='My donor dashboard').wait_for()
        assert await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), 'No mobile horizontal overflow'
        await page.screenshot(path='/tmp/browser/donor-dashboard/mobile.png')
        assert not errors, errors
        await browser.close()
        print('PASS: scoped queries, confirmed total, report readback, donor-linked donation, and mobile layout (mocked services).')

asyncio.run(main())
