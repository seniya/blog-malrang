# 말랑의 블로그

HTML 파일을 직접 편집하는 정적 블로그입니다. 프레임워크, JavaScript, 패키지 설치, 빌드, 데이터베이스가 필요하지 않습니다.

`public/`이 사이트 전체입니다. 제목, 문단, 목록, 링크, 표 등 기본 HTML 요소를 사용하며, `style.css`는 한글 글꼴·줄 간격·본문 너비와 표에만 최소한의 스타일을 더합니다. 글꼴은 설치된 Noto Sans KR, Noto Sans CJK KR, Apple SD Gothic Neo, 맑은 고딕 순으로 사용하고, 마지막에는 시스템 sans-serif를 사용합니다. 외부 웹폰트나 스크립트를 요청하지 않습니다.

화면 참고: [CERN의 HTML Tags](https://info.cern.ch/hypertext/WWW/MarkUp/Tags.html).

## 파일

- `public/index.html`: 글 목록
- `public/posts/*.html`: 본문
- `public/categories/`, `public/tags/`: 분류별 글 목록
- `public/uploads/`: 공개 글에 필요한 이미지와 다운로드
- `public/rss.xml`, `public/sitemap.xml`, `public/robots.txt`: 구독과 검색
- `deploy/blog.conf`: 기존 Nginx에 추가하는 블로그 가상 호스트

## 미리 보기

```sh
docker compose up -d
```

<http://localhost:8081>을 엽니다. 이 Compose는 로컬 미리 보기 전용입니다. 운영 사이트는 기존 `malrang-www` Nginx가 제공합니다.

```sh
docker compose exec -T preview nginx -t
docker compose down
```

## 글 작성과 배포

[글 작성 안내](docs/WRITING.md), [배포·복구 안내](docs/DEPLOYMENT.md)를 참고하세요. 운영 서버는 `public/`을 읽기 전용으로 마운트하므로, 해당 폴더를 수정하면 빌드 없이 반영됩니다.

기존 공개 글과 첨부 파일을 이관했습니다. 비공개 글과 이전 소스·미커밋 변경·DB는 Git에서 제외된 `backups/`에 보존되어 있습니다. `backups/LATEST_STATIC_MIGRATION`에는 이번 전환 백업 경로가 기록됩니다. 로그인, 관리자 편집기, API는 더 이상 제공하지 않습니다.
