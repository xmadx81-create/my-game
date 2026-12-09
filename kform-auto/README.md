# K-Form Auto (가칭) — 한국형 문서 자동화 MVP

쓰던 한글(HWP·HWPX) 양식은 그대로 두고, 구글시트·엑셀·JSON·AI 요청 데이터로 문서를 자동 생성합니다.

- **양식 자동 인식**: 누름틀, 셀 필드 이름, `{{항목}}`, 라벨 옆 빈 칸, 품목표(품목·수량·단가·금액)
- **자동 채움**: 지정 위치 텍스트만 교체하고 나머지는 원본 바이트 그대로 유지
- **한국형 계산·표기**: 공급가액·부가세·합계, 일금 ○○원정, 날짜, 사업자등록번호 검증
- **품목 행 자동 확장**, **일괄 생성**(CSV·XLSX·JSON → ZIP + 생성이력)
- **서식 보존 검증 리포트**, **HWP→HWPX 변환**(한컴오피스 불필요)
- 연동: CLI, REST API(FastAPI), AI 에이전트용 MCP 서버, 구글시트 Apps Script

사업 문서는 [`docs/00_종합보고서.md`](docs/00_종합보고서.md)부터 보세요.

## 설치

```bash
cd kform-auto
python -m venv .venv && . .venv/bin/activate
pip install -e ".[api,mcp,dev]"
python samples/make_samples.py        # 샘플 양식 4종 생성
python -m pytest -q                   # 테스트
```

## 사용

```bash
# 1) 양식 분석(입력 항목 자동 인식 → 스키마 저장)
kform analyze samples/templates/견적서.hwpx

# 2) 문서 1건
kform fill samples/templates/견적서.hwpx data.json -o 결과.hwpx

# 3) 시트/엑셀 일괄 생성(같은 견적번호 행 = 한 문서의 품목)
kform batch samples/templates/견적서.hwpx samples/data/견적_데이터.csv -p "{상호}_{견적일자}_견적서" -o 견적서.zip

# 4) HWP → HWPX 일괄 변환(원본 보존)
kform convert *.hwp -d 변환결과/

# 5) 보존 검증
kform verify 원본.hwpx 결과.hwpx

# 6) 형식 판별 + 구형 글꼴 인코딩 흔적 탐지(Global Form Lock 공통 엔진, 변환하지 않음)
kform detect 문서1.docx 양식.hwpx 미상파일.bin
```

### 국가별 표기(공통 엔진)

```python
from kform.locales import format_date, format_money
format_date("2026-12-09", "JP")      # '令和8年12月9日'
format_money(12345678, "NP")         # 'रु. १,२३,४५,६७८'
```

지원 범위와 미지원 항목은 `kform/locales.py`의 `SUPPORT_MATRIX`, 사업 방향은 `docs/global/00_작업지시서_변경판.md` 참고.

## API 서버

```bash
KFORM_API_KEYS="발급키:business" uvicorn kform.api:app --port 8080
# 문서: http://localhost:8080/docs
```

## AI 에이전트(MCP)

```json
{"mcpServers": {"kform": {"command": "python", "args": ["-m", "kform.mcp_server"], "cwd": "/path/to/kform-auto"}}}
```

도구: `analyze_template`, `preview_document`, `fill_document`, `batch_generate`, `convert_hwp`

## 구글시트

`integrations/apps-script/` 의 `Code.gs`, `Sidebar.html`, `appsscript.json` 을 시트의 Apps Script 프로젝트에 붙여 넣고 메뉴 **K-Form → 설정**에서 API 주소·키 입력 후 양식을 업로드합니다. (API 서버 배포 필요)

## 고지

본 제품은 한글과컴퓨터의 한글 문서 파일(.hwp) 공개 문서를 참고하여 개발하였습니다. 한글, HWP, HWPX는 ㈜한글과컴퓨터의 상표입니다.
오픈소스: python-hwpx(Apache-2.0), lxml(BSD), openpyxl(MIT), olefile(BSD), FastAPI(MIT), MCP Python SDK(MIT).
