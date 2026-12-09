#!/bin/bash
# GCE 시작 스크립트 (메타데이터 startup-script): SSH 없이 서버 설치·로그인·서명키·판매 시작을 마무리
# 진행 상황과 관리자 클릭용 링크는 시리얼 콘솔에 "ACPSETUP" 접두어로 출력
#   확인: gcloud compute instances get-serial-port-output acp-provider --zone us-central1-a | grep ACPSETUP
# 설치 완료 후 재부팅 시에는 provider만 기동 (멱등)
BRANCH=ccr-704e5dcf-f8lanv
INSTALL_URL="https://raw.githubusercontent.com/xmadx81-create/my-game/$BRANCH/acp-commerce/deploy/install.sh"
log() { echo "ACPSETUP $(date -u +%H:%M:%S) $*" > /dev/ttyS0; echo "ACPSETUP $*" >> /var/log/acp-setup.log; }

# 운영 상태 이전 (메타데이터 acp-state-import): provider 중지 → 병합 → 재기동 (같은 내용은 1회만)
IMP=$(curl -fs -H "Metadata-Flavor: Google" "http://metadata.google.internal/computeMetadata/v1/instance/attributes/acp-state-import" 2>/dev/null || true)
if [ -n "$IMP" ] && [ -d /var/lib/acp ]; then
  h=$(printf '%s' "$IMP" | sha256sum | cut -c1-16)
  if [ ! -f "/var/lib/acp/.import-$h" ]; then
    systemctl stop acp-provider 2>/dev/null
    printf '%s' "$IMP" > /var/lib/acp/import.json && chown acp:acp /var/lib/acp/import.json
    if runuser -u acp -- env ACP_DATA_DIR=/var/lib/acp NODE_NO_WARNINGS=1 /usr/local/bin/node /opt/acp/repo/acp-commerce/src/bin/admin.js import-state /var/lib/acp/import.json > /var/log/acp-import.log 2>&1; then
      touch "/var/lib/acp/.import-$h"; log "STATE_IMPORT ok $h $(tail -1 /var/log/acp-import.log)"
    else log "STATE_IMPORT FAILED $(tail -2 /var/log/acp-import.log | tr '\n' ' ')"; fi
  fi
fi

# 관리자 작업 (메타데이터 acp-actions, ';' 구분): SSH 없이 acpctl 실행. 허용 명령만, 같은 내용은 1회만
#   예: gcloud compute instances add-metadata acp-provider --metadata=acp-actions="update;mailto me@example.com;launch json-repair"
ACT=$(curl -fs -H "Metadata-Flavor: Google" "http://metadata.google.internal/computeMetadata/v1/instance/attributes/acp-actions" 2>/dev/null || true)
if [ -n "$ACT" ] && [ -f /var/lib/acp/.setup-done ]; then
  h=$(printf '%s' "$ACT" | sha256sum | cut -c1-16)
  if [ ! -f "/var/lib/acp/.actions-$h" ]; then
    log "ACTIONS start $h"
    printf '%s' "$ACT" | tr ';' '\n' | while read -r line; do
      line=$(echo "$line" | xargs)
      case "$line" in
        update) /opt/acp/repo/acp-commerce/deploy/acp-update.sh > /var/log/acp-update.log 2>&1; log "UPDATE $(tail -2 /var/log/acp-update.log | tr '\n' ' ')" ;;
        originallock-setup) OL_PUBLIC=1 bash /opt/acp/repo/acp-commerce/deploy/originallock-setup.sh > /var/log/acp-ol-setup.log 2>&1; log "OL_SETUP $(tail -4 /var/log/acp-ol-setup.log | tr '\n' ' ')" ;;
        "mailto "*|mail-test|"launch "*|status|backup)
          # shellcheck disable=SC2086
          /usr/local/bin/acpctl $line < /dev/null 2>&1 | grep -v "UNDICI\|trace-warnings" | tail -8 | sed "s/^/ACPSETUP act[${line%% *}]: /" > /dev/ttyS0 ;;
        "") ;;
        *) log "ACTION rejected (not allowed): ${line%% *}" ;;
      esac
    done
    touch "/var/lib/acp/.actions-$h"; log "ACTIONS done $h"
  fi
fi

if [ -f /var/lib/acp/.setup-done ]; then
  systemctl is-active --quiet acp-provider || systemctl restart acp-provider; sleep 30
  log "already set up -> provider $(systemctl is-active acp-provider)"
  runuser -u acp -- env ACP_DATA_DIR=/var/lib/acp NODE_NO_WARNINGS=1 /usr/local/bin/node /opt/acp/repo/acp-commerce/src/bin/admin.js metrics 2>/dev/null | /usr/local/bin/node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{try{const m=JSON.parse(d);console.log('OFFERINGS '+m.service.offerings.map(o=>o.service+':'+o.priceUsdc).join(' '))}catch(e){console.log('METRICS_ERR')}})" | sed 's/^/ACPSETUP /' > /dev/ttyS0
  exit 0
fi
log "setup start"

if [ ! -x /usr/local/bin/acpctl ] || [ ! -f /etc/acp-commerce.env ] || [ ! -d /opt/acp/repo/acp-commerce/node_modules ]; then
  log "install begin (5-10 min)"
  if curl -fsSL "$INSTALL_URL" | bash > /var/log/acp-install.log 2>&1; then log "install ok"; else log "install FAILED"; tail -20 /var/log/acp-install.log | sed 's/^/ACPSETUP install: /' > /dev/ttyS0; exit 1; fi
else
  log "install present -> update code"
  /opt/acp/repo/acp-commerce/deploy/acp-update.sh > /var/log/acp-update.log 2>&1 || true
fi

set -a; . /etc/acp-commerce.env; set +a
APP=/opt/acp/repo/acp-commerce
ACPJ() { runuser -u acp -- env ACP_DATA_DIR="$ACP_DATA_DIR" TS_KEYRING_BACKEND=file HOME=/home/acp NODE_NO_WARNINGS=1 PATH=/usr/local/bin:/usr/bin:/bin "$APP/node_modules/.bin/acp" "$@" --json 2>/dev/null | tail -1; }
field() { node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{try{const o=JSON.parse(d);console.log(o['$1']??'')}catch{console.log('')}})"; }

# 1) Virtuals 로그인 (관리자 링크 클릭 대기, 최대 55분)
if ! ACPJ agent list | grep -q "$AGENT_ID"; then
  out=$(ACPJ configure start)
  url=$(echo "$out" | field url); rid=$(echo "$out" | field requestId)
  [ -n "$url" ] || { log "LOGIN start FAILED: $out"; exit 1; }
  log "LOGIN_URL $url"
  res=$(ACPJ configure complete --request-id "$rid" --wait --timeout 3300)
  log "LOGIN_RESULT $res"
  echo "$res" | grep -q authenticated || { log "LOGIN not completed -> reboot VM to retry"; exit 1; }
else
  log "already logged in"
fi
ACPJ agent use --agent-id "$AGENT_ID" > /dev/null

# 2) 이 서버용 서명키 (정책 restricted = Virtuals Only, 관리자 링크 클릭 대기)
if [ ! -f /var/lib/acp/.signer-done ]; then
  out=$(ACPJ agent add-signer --agent-id "$AGENT_ID" --policy restricted --no-wait)
  url=$(echo "$out" | field signerUrl); rid=$(echo "$out" | field requestId); pk=$(echo "$out" | field publicKey)
  [ -n "$url" ] || { log "SIGNER request FAILED: $out"; exit 1; }
  log "SIGNER_URL $url"
  log "SIGNER_PUBKEY_PREFIX ${pk:0:30}"
  res=$(ACPJ agent signer-status --agent-id "$AGENT_ID" --request-id "$rid" --public-key "$pk" --wait --timeout 3300)
  log "SIGNER_RESULT $res"
  echo "$res" | grep -qiE "approved|active|agentName" || { log "SIGNER not completed -> reboot VM to retry"; exit 1; }
  touch /var/lib/acp/.signer-done
fi

# 3) 판매 시작
systemctl enable acp-provider >/dev/null 2>&1
systemctl restart acp-provider
sleep 30
log "PROVIDER $(systemctl is-active acp-provider)"
journalctl -u acp-provider -n 5 --no-pager | grep -v UNDICI | sed 's/^/ACPSETUP log: /' > /dev/ttyS0
touch /var/lib/acp/.setup-done
log "DONE"
