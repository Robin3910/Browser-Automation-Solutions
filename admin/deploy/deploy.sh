# 管理后台部署（拉取最新代码 + 重启服务）
#
# 用法（在服务器上）：
#   /root/xhs-admin/deploy.sh            # 拉取 main 最新代码并部署
#   /root/xhs-admin/deploy.sh --no-pull  # 不拉代码，只重建重启
#
# 目录布局：
#   /root/xhs-admin/app     → /root/xhs-admin/repo/admin（软链接，代码来自 git）
#   /root/xhs-admin/env     → 服务器环境变量（token、账号等），不随代码更新
#   /data/xhs-admin/admin.db → 数据库
#
# 接入 https 时，只需在 nginx 里把 443 反向代理到 127.0.0.1:3130，本脚本无需改动。
set -euo pipefail

ROOT=/root/xhs-admin
REPO=$ROOT/repo
APP=$ROOT/app
BRANCH=main

# 脚本会 git reset --hard 覆盖自身；先复制到临时文件再执行，避免读到半新半旧的内容
SELF=$(readlink -f "$0")
case "$SELF" in
  "$REPO"/*)
    cp "$SELF" /tmp/xhs-admin-deploy.sh
    exec bash /tmp/xhs-admin-deploy.sh "$@"
    ;;
esac

cd "$REPO"

if [ "${1:-}" != "--no-pull" ]; then
  echo "==> 拉取 origin/$BRANCH 最新代码"
  git fetch --prune origin
  # 服务器只做部署，任何本地改动都丢弃，保证与远端一致
  git reset --hard "origin/$BRANCH"
fi

echo "==> 当前版本: $(git log --oneline -1)"

# 代码目录通过软链接暴露给 docker compose；切换是原子的
ln -sfn "$REPO/admin" "$APP.tmp"
mv -T "$APP.tmp" "$APP"

cd "$APP"
COMPOSE=(docker compose --env-file "$ROOT/env" -f deploy/docker-compose.server.yml)
# ADMIN_* 变量来自 env 文件；compose 只含 admin 服务（nginx 负责对外）
"${COMPOSE[@]}" up -d --build

echo "==> 等待健康检查"
for i in $(seq 1 30); do
  if "${COMPOSE[@]}" exec -T admin \
      python -c "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:3130/healthz', timeout=2).status==200 else 1)" 2>/dev/null; then
    echo "==> 部署成功: http://127.0.0.1:3130/healthz"
    "${COMPOSE[@]}" ps
    exit 0
  fi
  sleep 2
done

echo "!! 健康检查超时，最近日志："
"${COMPOSE[@]}" logs --tail=50 admin
exit 1
