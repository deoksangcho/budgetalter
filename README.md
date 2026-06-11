# 추경 예산 변경요청 취합 시스템

추가경정예산 편성을 위해 담당자들에게 예산 변경요청을 받고, 관리자가 검토(반영/미반영)하는 웹앱입니다.

- **담당자**: 링크 접속 → 이름 + 공용 비밀번호 입력 → 자기 예산 항목을 찾아 증액/감액/신규 요청 등록
- **관리자**: `/admin` 접속 → 관리자 비밀번호 입력 → 전체 요청 검토, 반영/미반영 처리, CSV 다운로드

예산 항목(221건, `data/budget_items.json`)은 `사업관리카드.xlsx`에서 추출해 앱에 내장되어 있고, 변경요청만 Supabase에 저장됩니다.

## 배포 순서 (처음 한 번만)

### 1. Supabase 준비 (약 5분)

1. [supabase.com](https://supabase.com) 가입 → **New project** 생성 (무료 플랜, 리전은 Northeast Asia 권장)
2. 왼쪽 메뉴 **SQL Editor** → `supabase/schema.sql` 파일 내용을 붙여넣고 **Run**
3. **Settings > API** 에서 두 값을 복사해 둡니다:
   - `Project URL` → `SUPABASE_URL`
   - `service_role` 키 → `SUPABASE_SERVICE_ROLE_KEY` (⚠️ 절대 외부에 공개 금지)

### 2. Vercel 배포

1. 이 폴더(`budget-app`)를 GitHub 저장소에 푸시
2. [vercel.com](https://vercel.com) 가입(GitHub 연동) → **Add New > Project** → 저장소 선택
3. **Environment Variables** 에 아래 4개를 입력하고 **Deploy**:

   | 이름 | 값 |
   |---|---|
   | `SUPABASE_URL` | Supabase Project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase service_role 키 |
   | `STAFF_PASSWORD` | 담당자에게 안내할 공용 비밀번호 |
   | `ADMIN_PASSWORD` | 관리자(본인) 비밀번호 |

4. 배포 완료 후 생성된 주소(예: `https://xxx.vercel.app`)와 공용 비밀번호를 담당자들에게 안내

## 운영 방법

- 담당자 안내 예시: "링크 접속 → 본인 실명과 비밀번호 `○○○○` 입력 → 담당 사업 선택 → 항목별로 변경요청 등록"
- 관리자는 `주소/admin` 에서 요청별로 **반영/미반영** 처리하고 검토 의견을 남길 수 있습니다.
- **CSV 다운로드** 버튼으로 전체 요청을 엑셀에서 열어 추경 편성 자료로 활용하세요. (반영시 금액 컬럼 포함)
- 담당자는 자기 요청이 **대기** 상태일 때만 삭제할 수 있고, 처리 결과와 검토 의견을 화면에서 확인합니다.

## 예산 데이터 갱신

엑셀이 바뀌면 상위 폴더에서 다시 추출 후 재배포하면 됩니다:

```
python extract_budget.py            # 사업관리카드.xlsx → budget_items.json
copy budget_items.json budget-app\data\budget_items.json
```

## 로컬 개발

```
npm install
copy .env.local.example .env.local   # 값 채우기
npm run dev
```
