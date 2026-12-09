#!/usr/bin/env bash
# OriginalLock 서버 설치 (2026-12-09 관리자 승인) — 멱등, 여러 번 실행해도 안전
# 1) 이미지 엔진 의존성: Ubuntu 패키지(무료) + 엔진 자체 점검
# 2) 결과 이미지 저장소(/var/lib/acp/images, provider 쓰기 가능 경로)와 전달 서버(systemd, 읽기 전용 HTTP)
# 3) 공개 주소: OL_PUBLIC=1 이면 GCE 외부 IP를 IMAGE_PUBLIC_BASE로 기록 (방화벽 규칙은 gcloud로 별도 생성)
# 4) provider 재시작 → 출시 대기열이 엔진 확인 후 상품 등록
set -euo pipefail
APP=${APP:-/opt/acp/repo/acp-commerce}
ENV_FILE=/etc/acp-commerce.env
PORT=${IMAGE_HOST_PORT:-8090}
STORE=/var/lib/acp/images
log() { echo "[originallock-setup] $*"; }
setenv() { if grep -q "^$1=" "$ENV_FILE"; then sed -i "s|^$1=.*|$1=$2|" "$ENV_FILE"; else echo "$1=$2" >> "$ENV_FILE"; fi; }

if ! python3 -c "import cv2, numpy, PIL" 2>/dev/null; then
  export DEBIAN_FRONTEND=noninteractive
  # 미러 일시 장애(일부 색인 실패)에도 진행: update 실패는 무시하고 설치를 최대 3회 재시도
  for i in 1 2 3; do
    apt-get update -y >/dev/null 2>&1 || log "apt update warning (try $i)"
    if apt-get install -y --no-install-recommends python3 python3-numpy python3-pil python3-opencv >/dev/null; then break; fi
    log "apt install failed (try $i)"; sleep 20
  done
fi
python3 -c "import cv2, numpy, PIL; print('[originallock-setup] engine deps ok cv2', cv2.__version__)"

# 엔진 자체 점검: 가상 브랜드 샘플로 잠금 1회 (100% 일치해야 통과)
TMP=$(mktemp -d)
python3 "$APP/imaging/make_samples.py" "$TMP" >/dev/null
if echo "{\"op\":\"lock\",\"original\":\"$TMP/scene.png\",\"edited\":\"$TMP/scene_ai.png\",\"protect\":{\"template\":\"$TMP/logo.png\",\"instances\":2,\"dilate\":3},\"feather\":4,\"out_dir\":\"$TMP/out\"}" \
  | python3 "$APP/imaging/originallock.py" | grep -q '"pixel_match_ratio": 1.0'; then log "engine self-test ok"; else log "engine self-test FAILED"; rm -rf "$TMP"; exit 1; fi
rm -rf "$TMP"

install -d -o acp -g acp -m 0755 "$STORE"
# e2-micro(1GB) 메모리 보호: 이미지 최대 4.2MP (4MP 처리 시 엔진 최대 약 360MB)
setenv OL_MAX_PIXELS 4200000
setenv IMAGE_STORE_DIR "$STORE"
setenv IMAGE_RETENTION_HOURS 24

if [ "${OL_PUBLIC:-0}" = "1" ]; then
  IP=$(curl -fs -H "Metadata-Flavor: Google" "http://metadata.google.internal/computeMetadata/v1/instance/network-interfaces/0/access-configs/0/external-ip" || true)
  if [ -n "$IP" ]; then setenv IMAGE_PUBLIC_BASE "http://$IP:$PORT"; log "public base http://$IP:$PORT"; else log "external IP not found - inline delivery only"; fi
fi

cat >/etc/systemd/system/acp-image-host.service <<EOF
[Unit]
Description=OriginalLock result image host (read-only, token URLs, 24h retention)
After=network-online.target

[Service]
WorkingDirectory=$APP
EnvironmentFile=-$ENV_FILE
ExecStart=/usr/local/bin/node src/bin/image-host.js $PORT
Restart=always
RestartSec=10
User=acp
Group=acp
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
ReadWritePaths=$STORE
MemoryMax=96M

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable -q acp-image-host
systemctl restart acp-image-host
sleep 2
curl -fs "http://127.0.0.1:$PORT/healthz" >/dev/null && log "image host ok on :$PORT" || log "image host health check FAILED"
systemctl restart acp-provider && log "provider restarted (launch queue will register image offerings)"
