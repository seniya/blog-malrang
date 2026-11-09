# 정적 블로그 배포

## 운영 구성

```text
blog.malrang.net → Caddy (HTTPS) → malrang-www:8080 (Nginx) → /srv/blog
www.malrang.net  → Caddy (HTTPS) → malrang-www:80 (Nginx) → /usr/share/nginx/html
```

기존 Nginx의 내부 8080 포트로 블로그를 구분합니다. 호스트에는 이 포트를 공개하지 않습니다. 블로그는 `public/`만 공개하고 DB나 Node.js 서버를 실행하지 않습니다. 기존 홈페이지의 80 포트·파일·기본 가상 호스트는 유지합니다.

## Nginx에 연결

운영 Compose 파일은 `/media/malrang/HDD/docker/www/docker-compose.yml`입니다. `www` 서비스의 기존 볼륨에 다음 두 항목을 추가합니다. 저장소 위치를 옮기면 호스트 경로도 바꿉니다.

```yaml
services:
  www:
    volumes:
      - ./volume/html:/usr/share/nginx/html:ro
      - /home/malrang/workspace/blog-malrang/public:/srv/blog:ro
      - /home/malrang/workspace/blog-malrang/deploy/blog.conf:/etc/nginx/conf.d/blog.conf:ro
```

최초 적용 전 설정 파일을 백업합니다. `nginx -t` 검증용 임시 컨테이너는 공개 포트를 열지 않습니다.

```sh
docker compose -f /media/malrang/HDD/docker/www/docker-compose.yml config --quiet
docker compose -f /media/malrang/HDD/docker/www/docker-compose.yml run --rm --no-deps www nginx -t
docker compose -f /media/malrang/HDD/docker/www/docker-compose.yml up -d www
docker exec malrang-www nginx -t
```

볼륨을 처음 추가할 때 컨테이너를 재생성하므로 홈페이지에 짧은 재시작 시간이 생깁니다. 이후 HTML 수정에는 재시작이 필요 없습니다. `blog.conf`는 파일 바인드 마운트이므로 편집기가 파일을 교체한 경우 새 파일을 읽도록 위 `up` 명령에 `--force-recreate`를 추가합니다.

## Caddy 연결

`/media/malrang/HDD/docker/reverse-proxy/Caddyfile`의 블로그 블록만 다음과 같이 설정합니다. Caddy와 Nginx는 기존 `malrang.net` Docker 네트워크를 공유합니다.

```caddyfile
blog.malrang.net {
    encode zstd gzip
    reverse_proxy malrang-www:8080
}
```

```sh
docker exec malrang-caddy caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
docker exec malrang-caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
curl -fsSI https://blog.malrang.net/
curl -fsSI https://blog.malrang.net/posts/hwik-photo-viewer
curl -fsSI https://blog.malrang.net/rss.xml
curl -fsSI https://www.malrang.net/
```

정상 페이지는 200, 존재하지 않는 주소와 `/admin/login`, `/api/health`는 404여야 합니다. `/api/health`는 삭제되었으므로 상태 확인은 `/`을 사용합니다. ZIP 다운로드와 이미지도 확인한 뒤 기존 Next.js 컨테이너를 중지합니다.

```sh
docker update --restart=no malrang-blog
docker stop malrang-blog
```

이전 컨테이너는 정적 전환 후 중지했고, 2026-10-02에 HDD 복구 아카이브로 보관한 뒤 제거했습니다. 현재 블로그의 파일 위치와 Nginx 마운트는 유지합니다. 저장소 루트의 `compose.yaml`은 로컬 미리 보기만 실행하며, 운영 배포에 사용하지 않습니다.

## 백업과 복구

`backups/LATEST_STATIC_MIGRATION`이 가리키는 폴더에는 전환 전 `previous-workspace.tar.gz`, SQLite 온라인 백업 `blog.db`, 초안, 미커밋 변경 패치, 기존 Nginx Compose와 `Caddyfile`이 있습니다. `retired-root/`에는 제거한 소스와 설치 패키지, 이전 빌드도 보존합니다. 이 폴더와 기존 `data/`, `uploads/`는 공개 디렉터리 밖에 있으며 Git에서 제외됩니다.

이전 동적 블로그의 컨테이너·이미지·미사용 HDD 설정은 `/media/malrang/HDD/server-archives/docker-cleanup-20261002-234808`에 보관했습니다. `retired-blog-image.tar`는 중지 컨테이너의 쓰기 영역까지 포함한 이미지이며, SHA-256 확인과 실제 `docker load` 복원 검증을 통과했습니다. `restore-blog.compose.yaml`에는 당시 환경 변수·마운트·명령·healthcheck·네트워크를 보존했습니다. 인증 정보가 들어 있으므로 아카이브 디렉터리는 700, 관련 파일은 600으로 유지합니다. `legacy-hdd-blog/`는 사용하지 않던 HDD 블로그 설정과 과거 백업입니다.

긴급 복구가 필요할 때만 아래 명령을 실행합니다. 복구 Compose는 호스트 포트를 공개하지 않고 재시작 정책을 `no`로 설정합니다. 현재 `data/`, `uploads/`를 다시 마운트하므로 데이터를 먼저 별도 백업하고 복구할 시점을 결정합니다.

```sh
cd /media/malrang/HDD/server-archives/docker-cleanup-20261002-234808
sha256sum -c retired-blog-image.tar.sha256
docker load -i retired-blog-image.tar
docker compose -f restore-blog.compose.yaml up -d --no-build --pull never
docker inspect --format '{{.State.Health.Status}}' malrang-blog
```

백업 당시 이전 앱은 `unhealthy`였으므로 이미지 복원만으로 정상 동작이 보장되지는 않습니다. 복구 앱의 오류를 해결하고 health와 HTTP 응답을 확인한 후에만 Caddy의 블로그 upstream을 `malrang-blog:3000`으로 변경하고 검증·reload합니다. 정상 복구 후 재시작 정책은 `docker update --restart=unless-stopped malrang-blog`으로 되돌릴 수 있습니다. 정적 블로그의 Nginx 가상 호스트는 유지해도 됩니다.

소스까지 복원해야 한다면 백업 압축을 별도 폴더에 풀어 검토한 후 복원합니다. 현재 HTML을 덮어쓰거나 DB 원본을 삭제하지 않습니다. 새 정적 사이트의 백업 대상은 `public/`, `deploy/`, 운영 Nginx Compose와 Caddyfile입니다.
