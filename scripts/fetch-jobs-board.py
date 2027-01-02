#!/usr/bin/env python3
"""Rebuild jobs/board/jobs.json from employers' own job systems.

Only roles that the employer's system lists at run time are kept. A source that
fails is reported and its rows are left out, never carried over.
Run: python3 scripts/fetch-jobs-board.py
"""
import concurrent.futures as cf
import datetime, html, json, os, re, subprocess, time, urllib.error, urllib.request

TITLE = re.compile(r'transformer|transformator|trasformator|transformador|transformateur|\btrafo', re.I)
UA = {'User-Agent': 'curl/8.4.0', 'Accept': '*/*'}


def req(url, body=None):
    for attempt in range(4):
        try:
            r = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None,
                                       headers={**UA, 'Content-Type': 'application/json'})
            return urllib.request.urlopen(r, timeout=30).read().decode('utf-8', 'replace')
        except Exception as e:
            if attempt == 3 or getattr(e, 'code', 0) in (403, 404):
                raise
            time.sleep(15 * (attempt + 1))


def js(url, body=None):
    return json.loads(req(url, body))


CACHE_FILE = os.environ.get('JOBS_CACHE', '')  # lets an interrupted run resume
CACHE = json.load(open(CACHE_FILE)) if CACHE_FILE and os.path.exists(CACHE_FILE) else {}


def cached(key, make):
    if key not in CACHE:
        CACHE[key] = make()
        if CACHE_FILE:
            json.dump(CACHE, open(CACHE_FILE, 'w'))
    return CACHE[key]


def day(s):
    return (s or '')[:10]


def row(employer, title, location, url, posted='', country=''):
    return {'title': html.unescape(title).strip(), 'employer': employer, 'location': html.unescape(location or '').strip(),
            'country': country, 'url': url, 'posted': posted}


def paced(url, body=None):
    """Workday rate-limits bursts, so its calls go one at a time."""
    cmd = ['curl', '-sS', '--max-time', '30', '-w', '\n%{http_code}', '-H', 'Content-Type: application/json', '-H', 'Accept: application/json', url]
    if body is not None:
        cmd += ['--data', json.dumps(body)]
    for attempt in range(3):
        time.sleep(0.5)
        out, code = subprocess.run(cmd, capture_output=True, text=True).stdout.rsplit('\n', 1)
        if code == '200':
            return json.loads(out)
        if code in ('403', '404'):
            raise urllib.error.HTTPError(url, int(code), 'gone', None, None)
        time.sleep(8 * (attempt + 1))
    raise RuntimeError(f'Workday answered {code}')


def workday(employer, tenant, pod, site, pages):
    base = f'https://{tenant}.wd{pod}.myworkdayjobs.com/wday/cxs/{tenant}/{site}'
    found = []
    for i in range(pages):
        d = cached(f'{tenant}:page:{i}', lambda: paced(base + '/jobs', {'limit': 20, 'offset': i * 20, 'searchText': 'transformer', 'appliedFacets': {}}))
        found += [p for p in d['jobPostings'] if TITLE.search(p.get('title', ''))]
        if len(d['jobPostings']) < 20:
            break
    rows = []
    for p in found:
        try:
            j = cached(base + p['externalPath'], lambda: paced(base + p['externalPath'])['jobPostingInfo'])
        except urllib.error.HTTPError as e:
            if e.code in (403, 404):
                continue
            raise
        if j.get('canApply') is False:
            continue
        loc = j.get('location', '')
        extra = len(j.get('additionalLocations') or [])
        if extra:
            loc += f' (+{extra} more)'
        rows.append(row(employer, j['title'], loc, j['externalUrl'], day(j.get('startDate')),
                        (j.get('country') or {}).get('descriptor', '')))
    return rows


def siemens():
    out = {}
    for off in range(0, 300, 20):
        t = req(f'https://jobs.omterra.com/en_US/jobs/Jobs/transformer?folderRecordsPerPage=20&folderOffset={off}')
        arts = re.findall(r'<article class="article article--result">(.*?)</article>', t, re.S)
        new = 0
        for a in arts:
            m = re.search(r'href="(https://jobs\.omterra\.com/[^"]*FolderDetail/[^"]+?/(\d+))"[^>]*>\s*(.*?)\s*</a>', a, re.S)
            loc = re.search(r'article__header__text__location">\s*(.*?)\s*</p>', a, re.S)
            posted = re.search(r'Date Posted:</strong>\s*([0-9]{2}-[A-Za-z]{3}-[0-9]{4})', a)
            if not m or m.group(2) in out:
                continue
            new += 1
            title = re.sub(r'\s+', ' ', m.group(3))
            place = re.sub(r'\s+', ' ', loc.group(1)) if loc else ''
            iso = datetime.datetime.strptime(posted.group(1), '%d-%b-%Y').date().isoformat() if posted else ''
            out[m.group(2)] = row('Omterra (Siemens Energy)', title, place, m.group(1), iso, place.split(',')[-1].strip()) if TITLE.search(title) else None
        if not new:
            break
    return [r for r in out.values() if r]


def recruitee(employer, slug):
    rows = []
    for o in js(f'https://{slug}.recruitee.com/api/offers/')['offers']:
        rows.append(row(employer, o['title'], ', '.join(x for x in [o.get('city'), o.get('country')] if x),
                        o['careers_url'], day(o.get('published_at')), o.get('country') or ''))
    return rows


def greenhouse(employer, slug):
    return [row(employer, j['title'], j['location']['name'], j['absolute_url'], day(j.get('first_published')), 'United States')
            for j in js(f'https://boards-api.greenhouse.io/v1/boards/{slug}/jobs')['jobs']]


def workable(employer, slug):
    return [row(employer, j['title'], ', '.join(x for x in [j.get('city'), j.get('state'), j.get('country')] if x),
                j['url'], day(j.get('published_on')), j.get('country') or '')
            for j in js(f'https://apply.workable.com/api/v1/widget/accounts/{slug}')['jobs']]


def hammond():
    base = 'https://recruiting.ultipro.ca/HAM5000HAMM/JobBoard/d886e470-2a21-498f-9532-54d7b09cb302'
    d = js(base + '/JobBoardView/LoadSearchResults', {'opportunitySearch': {'Top': 100, 'Skip': 0, 'QueryString': '', 'OrderBy': [], 'Filters': []},
           'matchCriteria': {'PreferredJobs': [], 'Educations': [], 'LicenseAndCertifications': [], 'Skills': [], 'hasNoLicenses': False, 'SkippedSkills': []}})
    rows = []
    for o in d['opportunities']:
        a = (o.get('Locations') or [{}])[0].get('Address') or {}
        country = (a.get('Country') or {}).get('Name', '')
        place = ', '.join(x for x in [a.get('City'), (a.get('State') or {}).get('Name'), country] if x)
        rows.append(row('Hammond Power Solutions', o['Title'], place, f"{base}/OpportunityDetail?opportunityId={o['Id']}", day(o.get('PostedDate')), country))
    return rows


def resa():
    base = 'https://recruiting2.ultipro.com/RES1015RPLLC/JobBoard/dc0817a6-b35b-4938-ae2a-d5d14087e134'
    d = js(base + '/JobBoardView/LoadSearchResults', {'opportunitySearch': {'Top': 200, 'Skip': 0, 'QueryString': 'transformer', 'OrderBy': [], 'Filters': []},
           'matchCriteria': {'PreferredJobs': [], 'Educations': [], 'LicenseAndCertifications': [], 'Skills': [], 'hasNoLicenses': False, 'SkippedSkills': []}})
    rows = []
    for o in d['opportunities']:
        if not re.search(r'transformer|field tech|power systems', o['Title'], re.I):
            continue
        a = (o.get('Locations') or [{}])[0].get('Address') or {}
        country = (a.get('Country') or {}).get('Name', '')
        place = ', '.join(x for x in [a.get('City'), (a.get('State') or {}).get('Name'), country] if x)
        rows.append(row('RESA Power', o['Title'], place, f"{base}/OpportunityDetail?opportunityId={o['Id']}", day(o.get('PostedDate')), country))
    return rows


def pinpoint(employer, slug):
    rows = []
    for j in js(f'https://{slug}.pinpointhq.com/postings.json')['data']:
        loc = j.get('location') or {}
        place = loc.get('name') or ', '.join(x for x in [loc.get('city'), loc.get('province')] if x)
        rows.append(row(employer, j['title'], place, j['url'], '', 'United States'))
    return rows


def nowak():
    t = req('https://www.careers-page.com/the-nowak-group')
    rows = []
    for m in re.finditer(r'<a href="(/the-nowak-group/job/[A-Z0-9]+)" class="text-secondary">\s*<h5[^>]*>\s*(.*?)\s*(?:<i [^>]*></i>\s*)?</h5>.*?fa-map-marker-alt"\s*></i>\s*(.*?)\s*</span>', t, re.S):
        title = re.sub(r'\s+', ' ', m.group(2))
        if not re.search(r'transformer|neta|test|substation|relay', title, re.I):
            continue
        place = re.sub(r'\s+', ' ', m.group(3))
        parts = place.split(', ')
        if len(parts) == 3 and parts[0] == parts[1]:
            place = f'{parts[0]}, {parts[2]}'
        rows.append(row('The Nowak Group (recruiter)', title, place, 'https://www.careers-page.com' + m.group(1), '', place.split(',')[-1].strip()))
    return rows


def paylocity(employer, path):
    t = req('https://recruiting.paylocity.com/recruiting/jobs/All/' + path)
    m = re.search(r'window\.pageData = (\{.*?\});\s*\n', t, re.S)
    rows = []
    for j in json.loads(m.group(1))['Jobs']:
        if j.get('IsInternal'):
            continue
        loc = j.get('JobLocation') or {}
        place = ', '.join(x for x in [loc.get('City'), loc.get('State'), loc.get('Country')] if x) or j.get('LocationName', '')
        rows.append(row(employer, j['JobTitle'], place, f"https://recruiting.paylocity.com/recruiting/jobs/Details/{j['JobId']}", day(j.get('PublishedDate')), loc.get('Country') or ''))
    return rows


SOURCES = [
    ('GE Vernova', lambda: workday('GE Vernova', 'gevernova', 5, 'Vernova_ExternalSite', 10)),
    ('Hitachi Energy', lambda: workday('Hitachi Energy', 'hitachi', 1, 'hitachi', 25)),
    ('Siemens Energy', siemens),
    ('SGB-SMIT', lambda: recruitee('SGB-SMIT', 'sgbsmitgroup')),
    ('SGB-SMIT USA', lambda: recruitee('SGB-SMIT USA', 'sgbsmitusa')),
    ('Hammond Power Solutions', hammond),
    ('Maddox', lambda: greenhouse('Maddox Transformer', 'maddoxindustrialtransformer')),
    ('CAM TRAN', lambda: workable('CAM TRAN', 'camtran')),
    ('RESA Power', resa),
    ('Emerald Transformer', lambda: pinpoint('Emerald Transformer', 'emeraldtransformer')),
    ('Nowak Group', nowak),
    ('VanTran', lambda: paylocity('VanTran Transformers', 'bcdf9e68-390f-4301-9ef0-35fa3efddf66/VanTran')),
]

COUNTRY = {'us': 'United States', 'usa': 'United States', 'united states of america': 'United States', 'united states': 'United States',
           'deutschland': 'Germany', 'viet nam': 'Vietnam', 'türkiye': 'Turkey', 'turkiye': 'Turkey', 'korea, republic of': 'South Korea',
           'united kingdom of great britain and northern ireland': 'United Kingdom'}
FUNCTIONS = [
    ('Internships & apprentices', r'intern\b|internship|apprentic|working student|werkstudent|praktik|trainee|co-op'),
    ('Engineering & design', r'engineer|design|r&d|ingenieur|ingénieur|ingegnere|entwickl|drafter|technolog'),
    ('Service, test & field', r'service|field|test|commission|maintenance|repair|inspector|lab\b'),
    ('Manufacturing & quality', r'winder|winding|assembl|operator|weld|technician|production|manufactur|quality|plant|machin|paint|crane|material|warehouse|logistic|forklift|electrician|fabricat|core|tank|shift|safety|ehs|maintain'),
    ('Sales & commercial', r'sales|commercial|account|business|estimat|proposal|tender|quot|market|customer'),
]


def function_of(title):
    t = title.lower()
    for name, pat in FUNCTIONS:
        if re.search(pat, t):
            return name
    return 'Supply chain, projects & support'


NOT_A_ROLE = re.compile(r'initiative application|banco de talentos|talent (pool|community)|general (listing|application)|referrals only|speculative|consulting|webinar|masterclass', re.I)
SITE = 'https://transformerpath.com'


def render(checked, rows):
    esc = lambda s: html.escape(s, quote=True)
    src = open('jobs.html', encoding='utf-8').read()

    def part(tag):
        block = re.search(rf'<{tag}[ >].*?</{tag}>', src, re.S).group(0)
        return re.sub(r'href="/(?!/)', f'href="{SITE}/', block)

    def when(d):
        return datetime.date.fromisoformat(d).strftime('%-d %b %Y') if d else ''

    items = []
    for r in rows:
        host = r['url'].split('/')[2]
        posted = f' · posted {when(r["posted"])}' if r['posted'] else ''
        items.append(
            f'<li class="jb-row" data-c="{esc(r["country"])}" data-f="{esc(r["function"])}" data-e="{esc(r["employer"])}">'
            f'<div><h3>{esc(r["title"])}</h3><p><strong>{esc(r["employer"])}</strong> · {esc(r["location"] or "Location not stated")}</p>'
            f'<p class="jb-src">{esc(r["function"])}{posted} · source: {esc(host)}</p></div>'
            f'<a class="btn btn-amber btn-sm" href="{esc(r["url"])}" target="_blank" rel="noopener nofollow" aria-label="Apply for {esc(r["title"])} at {esc(r["employer"])}">Apply at employer</a></li>')

    def options(key):
        counts = {}
        for r in rows:
            counts[r[key]] = counts.get(r[key], 0) + 1
        return ''.join(f'<option value="{esc(k)}">{esc(k)} ({n})</option>' for k, n in sorted(counts.items()))

    employers = len({r['employer'] for r in rows})
    countries = len({r['country'] for r in rows})
    page = open('scripts/jobs-board.tpl', encoding='utf-8').read()
    for key, val in {'HEADER': part('header'), 'FOOTER': part('footer'), 'ROWS': '\n'.join(items), 'COUNT': str(len(rows)),
                     'EMPLOYERS': str(employers), 'COUNTRIES': str(countries), 'CHECKED': when(checked), 'CHECKED_ISO': checked,
                     'OPT_C': options('country'), 'OPT_F': options('function'), 'OPT_E': options('employer')}.items():
        page = page.replace('{{%s}}' % key, val)
    open('jobs/board/index.html', 'w', encoding='utf-8').write(page)


def run(src):
    name, fn = src
    try:
        return name, fn(), None
    except Exception as e:
        return name, [], f'{type(e).__name__}: {e}'


def main():
    rows, seen, report = [], set(), []
    with cf.ThreadPoolExecutor(9) as ex:
        for name, found, err in ex.map(run, SOURCES):
            report.append((name, len(found), err))
            for r in found:
                key = (r['employer'], r['title'].lower(), r['location'].lower())
                if key in seen or not r['url'].startswith('https://'):
                    continue
                seen.add(key)
                c = (r['country'] or r['location'].split(',')[-1]).strip()
                r['country'] = COUNTRY.get(c.lower(), c) or 'Not stated'
                r['function'] = function_of(r['title'])
                rows.append(r)
    rows = [r for r in rows if not NOT_A_ROLE.search(r['title'])]
    rows.sort(key=lambda r: (r['posted'], r['employer'], r['title']), reverse=True)
    today = datetime.date.today().isoformat()
    json.dump({'checked': today, 'jobs': rows}, open('jobs/board/jobs.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    render(today, rows)
    for line in report:
        print(*line)
    print('total', len(rows))


if __name__ == '__main__':
    main()
