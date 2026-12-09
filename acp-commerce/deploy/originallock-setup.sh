#!/usr/bin/env bash
# OriginalLock 서버 설치 (관리자 승인 후 1회 실행) — 비용 발생 없음(무료 등급 내), 단 공개 포트 개방은 외부 노출이므로 승인 필요
# 1) 이미지 엔진 의존성: Debian 패키지(무료)
# 2) 결과 이미지 전달 서버(systemd) 등록
# 3) 방화벽 개방은 이 스크립트가 하지 않음 → 아래 안내 명령을 관리자가 직접 실행
set -euo pipefail
APP=${APP:-/opt/acp-commerce}
PORT=${IMAGE_HOST_PORT:-8090}

apt-get update -y
apt-get install -y --no-install-recommends python3 python3-numpy python3-pil python3-opencv
python3 -c "import cv2, numpy, PIL; print('engine deps ok', cv2.__version__)"

# 엔진 자체 점검: 가상 브랜드 샘플로 잠금·검수 1회
TMP=$(mktemp -d)
python3 "$APP/imaging/make_samples.py" "$TMP" >/dev/null
echo "{\"op\":\"lock\",\"original\":\"$TMP/scene.png\",\"edited\":\"$TMP/scene_ai.png\",\"protect\":{\"template\":\"$TMP/logo.png\",\"instances\":2,\"dilate\":3},\"feather\":4,\"out_dir\":\"$TMP/out\"}" \
  | python3 "$APP/imaging/originallock.py" | grep -q '"pixel_match_ratio": 1.0' && echo "engine self-test ok"
rm -rf "$TMP"

mkdir -p "$APP/data/images"
# e2-micro(1GB) 메모리 보호: 이미지 최대 4.2MP (4MP 처리 시 엔진 최대 약 360MB)
grep -q '^OL_MAX_PIXELS=' /etc/acp-commerce.env 2>/dev/null || echo 'OL_MAX_PIXELS=4200000' >> /etc/acp-commerce.env
cat >/etc/systemd/system/acp-image-host.service <<EOF
[Unit]
Description=OriginalLock result image host
After=network-online.target

[Service]
WorkingDirectory=$APP
EnvironmentFile=-/etc/acp-commerce.env
Environment=IMAGE_STORE_DIR=$APP/data/images
ExecStart=/usr/bin/node src/bin/image-host.js $PORT
Restart=always
User=nobody
Group=nogroup
NoNewPrivileges=true
ProtectSystem=strict
ReadWritePaths=$APP/data/images
MemoryMax=96M

[Install]
WantedBy=multi-user.target
EOF
chown -R nobody:nogroup "$APP/data/images"
systemctl daemon-reload
systemctl enable --now acp-image-host
echo "image host on :$PORT"
echo
echo "[관리자 승인 후 실행] 방화벽 개방 및 공개 주소 설정:"
echo "  gcloud compute firewall-rules create acp-image-host --allow tcp:$PORT --target-tags acp-provider"
echo "  echo 'IMAGE_PUBLIC_BASE=http://<고정IP 또는 도메인>:$PORT' >> /etc/acp-commerce.env && systemctl restart acp-provider"
echo "  (권장: 고정 IP 또는 도메인 + HTTPS. 고정 IP는 사용 중이면 무료/미사용 시 과금 — 최신 요금 확인 필요)"
