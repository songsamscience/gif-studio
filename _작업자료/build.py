"""조각들을 배포용 단일 index.html로 조립합니다. 표준 Python만 사용합니다.

쓰는 법: python3 build.py [나갈 파일]   (생략하면 한 칸 위 폴더의 index.html)
"""
from pathlib import Path
import sys

VERSION = '2.0'
SS_DATE = '2026-12-26'
source = Path(__file__).resolve().parent


def read(name):
    return (source / name).read_text(encoding='utf-8')


def script(name):
    # HTML 파서가 문자열 안의 종료 태그를 script 끝으로 읽지 않게 합니다.
    return read(name).replace('</script', '<\\/script')


parts = {
    '__SS_CSS__': read('songsam-ui.css'),
    '__SS_JS__': script('songsam-ui.js'),
    '__APP_CSS__': read('app.css'),
    '__ICON_NOTICE__': read('icon-notice.html').strip(),
    '__APP_SCRIPTS__': '\n'.join('<script>\n' + script(n) + '\n</script>' for n in ['encoder.js', 'capture.js', 'media.js', 'app.js']),
}
html = read('shell.html')
for mark, text in parts.items():
    assert html.count(mark) == 1, mark
    html = html.replace(mark, text)
html = html.replace('__VERSION__', VERSION).replace('__SS_DATE__', SS_DATE)
target = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else source.parent / 'index.html'
target.write_text(html, encoding='utf-8')
print(f'{target}\n{target.stat().st_size:,} bytes')
