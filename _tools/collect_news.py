"""Collect public article metadata. Run with a path to the JSON snapshot."""
import concurrent.futures
import json
import re
import sys
import xml.etree.ElementTree as ET
from datetime import datetime
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, urlencode, urljoin, urlsplit, urlunsplit
from urllib.request import Request, urlopen


POLICY = "https://www.korea.kr/news/ministryNewsList.do?repCode=C00019"
SOURCES = [
    ("보안공지", "보호나라", "https://www.boho.or.kr/kr/rss.do?bbsId=B0000133"),
    ("가이드·지침", "보호나라", "https://www.boho.or.kr/kr/rss.do?bbsId=B0000127"),
    ("보안뉴스", "데일리시큐", "https://www.dailysecu.com/rss/allArticle.xml"),
    ("기관 발표", "KISA", "https://www.kisa.or.kr/rss/402"),
    ("정부정책", "개인정보보호위원회", POLICY),
]
SECURITY = re.compile("보안|정보보호|개인정보|해킹|해커|사이버|유출|취약|인증|암호|랜섬|침해|탈취|악성|피싱|스미싱|프라이버시|제로트러스트|위협|방화벽|CVE|ISMS|침입|백업|시큐|접근통제", re.I)


def compact(text):
    return " ".join(unescape(text).split())


class PolicyLinks(HTMLParser):
    """Policy headlines, dates and publishers are within the same list anchor."""
    def __init__(self):
        super().__init__()
        self.items = []
        self.url = None
        self.in_title = False

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            href = dict(attrs).get("href") or ""
            link = urlsplit(urljoin(POLICY, href))
            identifier = parse_qs(link.query).get("newsId", [""])[0]
            self.url = None
            if (link.hostname == "www.korea.kr" and identifier.isdigit() and
                    link.path in ("/news/policyNewsView.do", "/briefing/pressReleaseView.do")):
                self.url = f"https://www.korea.kr{link.path}?newsId={identifier}"
                self.title, self.text = [], []
                self.in_title = False
        elif self.url and tag == "strong":
            self.in_title = True

    def handle_data(self, text):
        if self.url:
            self.text.append(text)
            if self.in_title:
                self.title.append(text)

    def handle_endtag(self, tag):
        if tag == "strong":
            self.in_title = False
        if tag == "a" and self.url:
            info = compact(" ".join(self.text))
            date = re.search(r"\b20\d{2}-\d\d-\d\d\b", info)
            title = compact("".join(self.title))
            if date and title and "개인정보보호위원회" in info:
                self.items.append((self.url, title, date[0]))
            self.url = None


def collect(source):
    category, publisher, feed = source
    req = Request(feed, headers={"User-Agent": "SecurityFolio/1.0 (+https://rlarbfbd.github.io/news.html)"})
    with urlopen(req, timeout=25) as response:
        raw = response.read(8_000_001)
    if len(raw) > 8_000_000:
        raise ValueError("oversize response")
    if feed == POLICY:
        parser = PolicyLinks()
        parser.feed(raw.decode("utf-8"))
        rows = parser.items
    else:
        rows = [(item.findtext("link") or "", item.findtext("title") or "", item.findtext("pubDate") or "")
                for item in ET.fromstring(raw).findall(".//item")]
    if not rows:
        raise ValueError("no articles found")
    result = []
    for href, title, published in rows:
        link = urlsplit(unescape(href.strip()))
        if link.scheme not in ("https", "http") or link.hostname != urlsplit(feed).hostname:
            continue
        query = parse_qs(link.query)
        if publisher == "보호나라":
            query = {key: query[key] for key in ("bbsId", "menuNo", "nttId") if key in query}
            if "nttId" not in query:
                continue
        url = urlunsplit(("https", link.hostname, link.path, urlencode(query, doseq=True), ""))
        title = compact(title)
        if not title or (publisher == "데일리시큐" and not SECURITY.search(title)):
            continue
        stamp = published.strip()
        datetime.fromisoformat(stamp)
        result.append(dict(url=url, title=title, published=stamp, source=publisher, category=category))
    if not result and publisher != "데일리시큐":
        raise ValueError("no valid entries")
    return result


def update(path):
    previous = json.loads(path.read_text(encoding="utf-8")) if path.exists() else []
    items = {item["url"]: item for item in previous}
    successes = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        jobs = {pool.submit(collect, source): source for source in SOURCES}
        for job in concurrent.futures.as_completed(jobs):
            category, name, _ = jobs[job]
            try:
                batch = job.result()
            except Exception as error:
                print(f"::warning::{name} {category}: {error}", file=sys.stderr)
                continue
            items.update((item["url"], item) for item in batch)
            successes += 1
            print(f"{name} {category}: {len(batch)}")
    if not successes or not items:
        raise SystemExit("No usable sources. Keeping previous snapshot.")
    ordered = sorted(items.values(), key=lambda i: (i["published"], i["url"]), reverse=True)
    # Keep quieter official feeds visible even when news volume is high.
    counts, kept = {}, []
    for item in ordered:
        category = item["category"]
        counts[category] = counts.get(category, 0) + 1
        if counts[category] <= 80:
            kept.append(item)
    path.write_text(json.dumps(kept, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    update(Path(sys.argv[1]))
