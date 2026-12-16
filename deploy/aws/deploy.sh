#!/usr/bin/env bash
# Deploy bizz2us web and/or admin to AWS Lightsail container services (ap-south-1).
# Runs on your own computer, never on hosted CI. See deploy/aws/README.md.
#
#   deploy/aws/deploy.sh web|admin|all [--env test] [--migrate] [--allow-dirty]
#
# AWS: short-lived credentials from the "bizz2us-deploy" profile (role bizz2us-deploy,
#      assumed with your YubiKey). Doppler: you are logged in with `doppler login`.
set -euo pipefail

REGION="ap-south-1"
AWS_PROFILE="${AWS_PROFILE:-bizz2us-deploy}"
export AWS_PROFILE AWS_REGION="$REGION" AWS_DEFAULT_REGION="$REGION" AWS_PAGER=""
DOPPLER_PROJECT="${DOPPLER_PROJECT:-bizz2us}"
POWER="nano" # 0.25 vCPU, 512 MB - about USD 7 a month per service
SCALE=1
KEEP_IMAGES=5

TMP_DIRS=()
cleanup() { [ ${#TMP_DIRS[@]} -eq 0 ] || rm -rf "${TMP_DIRS[@]}"; }
trap cleanup EXIT

die() { echo "deploy: $*" >&2; exit 1; }
say() { echo "==> $*"; }

usage() {
  sed -n '2,9p' "$0" | sed 's/^# \{0,1\}//'
  exit 1
}

TARGET="${1:-}"; shift || true
ENV_NAME="test"; MIGRATE=0; ALLOW_DIRTY=0
while [ $# -gt 0 ]; do
  case "$1" in
    --env) ENV_NAME="${2:?--env needs a value}"; shift 2 ;;
    --migrate) MIGRATE=1; shift ;;
    --allow-dirty) ALLOW_DIRTY=1; shift ;;
    *) usage ;;
  esac
done
case "$TARGET" in web) APPS=(web) ;; admin) APPS=(admin) ;; all) APPS=(web admin) ;; *) usage ;; esac
[[ "$ENV_NAME" =~ ^[a-z0-9]+$ ]] || die "--env must be lowercase letters and digits"

for tool in aws lightsailctl docker doppler jq git curl; do
  command -v "$tool" >/dev/null || die "$tool is not installed (see deploy/aws/README.md)"
done

ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"
if [ "$ALLOW_DIRTY" -ne 1 ] && [ -n "$(git status --porcelain)" ]; then
  die "uncommitted changes; commit them or pass --allow-dirty"
fi
SHA="$(git rev-parse --short=10 HEAD)"
[ "$ALLOW_DIRTY" -eq 1 ] && [ -n "$(git status --porcelain)" ] && SHA="${SHA}-dirty"

# --- AWS identity: must be the short-lived deploy role, not long-lived keys -------------
say "Checking AWS sign-in (profile $AWS_PROFILE)"
CALLER_ARN="$(aws sts get-caller-identity --query Arn --output text)" \
  || die "no valid AWS session; sign in with your YubiKey (see README) and retry"
case "$CALLER_ARN" in
  *":assumed-role/bizz2us-deploy/"*) ;;
  *) die "signed in as $CALLER_ARN; expected the assumed role bizz2us-deploy" ;;
esac

doppler_config_for() {
  local var
  var="DOPPLER_CONFIG_$(echo "$1" | tr '[:lower:]' '[:upper:]')"
  [ -n "${!var:-}" ] || die "set $var to the Doppler config for $1 (for example ${ENV_NAME}_$1)"
  echo "${!var}"
}
dget() { doppler secrets get "$3" --project "$1" --config "$2" --plain 2>/dev/null || true; }

# --- Safety checks on each app's Doppler config (values are not printed) ---------------
for app in "${APPS[@]}"; do
  cfg="$(doppler_config_for "$app")"
  say "Checking Doppler config $DOPPLER_PROJECT/$cfg"
  for name in DATABASE_URL AUTH_SECRET; do
    [ -n "$(dget "$DOPPLER_PROJECT" "$cfg" "$name")" ] || die "$name is missing in $cfg"
  done
  [ -z "$(dget "$DOPPLER_PROJECT" "$cfg" STORAGE_LOCAL_DIR)" ] \
    || die "STORAGE_LOCAL_DIR is set in $cfg; container disks are wiped on every deploy. Use BLOB_READ_WRITE_TOKEN."
  [ "$(dget "$DOPPLER_PROJECT" "$cfg" DEFAULT_OTP)" = "off" ] \
    || echo "    warning: the default sign-in code is ON in $cfg: anyone who knows it can sign in to the public URL. Set DEFAULT_OTP=off to disable."
  [ -n "$(dget "$DOPPLER_PROJECT" "$cfg" BLOB_READ_WRITE_TOKEN)" ] \
    || echo "    warning: BLOB_READ_WRITE_TOKEN is not set in $cfg; file uploads will not work"
done

# --- Optional database migration (Neon) -------------------------------------------------
if [ "$MIGRATE" -eq 1 ]; then
  cfg="$(doppler_config_for "${APPS[0]}")"
  say "Applying Prisma migrations with DATABASE_URL from $cfg"
  read -r -p "    Run 'prisma migrate deploy' against that database now? [y/N] " answer
  [ "$answer" = "y" ] || die "migration cancelled"
  doppler run --project "$DOPPLER_PROJECT" --config "$cfg" -- corepack pnpm --filter @juris/db db:migrate:deploy
fi

service_json() {
  aws lightsail get-container-services --service-name "$1" --output json 2>/dev/null \
    | jq -c '.containerServices[0] // empty' || true
}

wait_for_service_state() { # service, wanted states (regex), max seconds
  local svc="$1" want="$2" max="$3" waited=0 state
  while :; do
    state="$(service_json "$svc" | jq -r '.state // "MISSING"')"
    [[ "$state" =~ ^($want)$ ]] && return 0
    [ "$waited" -ge "$max" ] && die "$svc is $state after ${max}s"
    sleep 15; waited=$((waited + 15))
  done
}

deploy_app() {
  local app="$1" cfg svc url image_ref health token_name token version site_url wa
  cfg="$(doppler_config_for "$app")"
  svc="bizz2us-${app}-${ENV_NAME}"
  [ "$app" = "web" ] && health="/" || health="/login"

  # 1. Container service (created once, nano x1).
  if [ -z "$(service_json "$svc")" ]; then
    say "Creating Lightsail container service $svc ($POWER x$SCALE)"
    aws lightsail create-container-service --service-name "$svc" --power "$POWER" --scale "$SCALE" \
      --tags key=project,value=bizz2us key=app,value="$app" key=env,value="$ENV_NAME" >/dev/null
  fi
  wait_for_service_state "$svc" "READY|RUNNING" 900
  url="$(service_json "$svc" | jq -r '.url' | sed 's:/*$::')"

  # 2. Image (linux/amd64, values baked in at build time come from Doppler).
  site_url="$(dget "$DOPPLER_PROJECT" "$cfg" SITE_URL)"; site_url="${site_url:-$url}"
  wa="$(dget "$DOPPLER_PROJECT" "$cfg" NEXT_PUBLIC_WHATSAPP_NUMBER)"
  indexing="$(dget "$DOPPLER_PROJECT" "$cfg" ALLOW_INDEXING)"
  say "Building $app image ($SHA)"
  docker buildx build --platform linux/amd64 --load \
    --build-arg APP="$app" --build-arg SITE_URL="$site_url" \
    --build-arg NEXT_PUBLIC_WHATSAPP_NUMBER="$wa" \
    --build-arg ALLOW_INDEXING="$indexing" \
    -t "bizz2us-${app}:${SHA}" .

  say "Pushing image to $svc"
  image_ref="$(aws lightsail push-container-image --service-name "$svc" --label "$app-$SHA" \
    --image "bizz2us-${app}:${SHA}" | grep -o '":[^"]*"' | tail -1 | tr -d '"')"
  [ -n "$image_ref" ] || die "could not read the pushed image name"

  # 3. A fresh read-only Doppler service token for this deployment.
  token_name="lightsail-${svc}-$(date -u +%Y%m%dT%H%M%SZ)"
  token="$(doppler configs tokens create "$token_name" --project "$DOPPLER_PROJECT" --config "$cfg" --plain)"
  [ -n "$token" ] || die "could not create a Doppler service token"

  # The token is written only to a private temporary folder and removed right after use.
  local tmp; tmp="$(mktemp -d)"; chmod 700 "$tmp"; TMP_DIRS+=("$tmp")
  jq -n --arg image "$image_ref" --arg token "$token" --arg app "$app" '{
    app: {
      image: $image,
      ports: { "8080": "HTTP" },
      environment: { DOPPLER_TOKEN: $token, AUTH_TRUST_HOST: "true" }
    }
  }' >"$tmp/containers.json"
  jq -n --arg health "$health" '{
    containerName: "app", containerPort: 8080,
    healthCheck: { path: $health, successCodes: "200-399", intervalSeconds: 10,
                   timeoutSeconds: 5, healthyThreshold: 2, unhealthyThreshold: 3 }
  }' >"$tmp/endpoint.json"

  say "Deploying $image_ref to $svc"
  version="$(aws lightsail create-container-service-deployment --service-name "$svc" \
    --containers "file://$tmp/containers.json" --public-endpoint "file://$tmp/endpoint.json" \
    --query 'containerService.nextDeployment.version' --output text)" || {
    rm -rf "$tmp"; revoke_tokens "$cfg" "$token_name" only
    die "Lightsail refused the deployment of $svc"
  }
  rm -rf "$tmp"

  local state waited=0
  while :; do
    state="$(aws lightsail get-container-service-deployments --service-name "$svc" --output json \
      | jq -r --argjson v "$version" '.deployments[] | select(.version == $v) | .state')"
    case "$state" in
      ACTIVE) break ;;
      FAILED)
        revoke_tokens "$cfg" "$token_name" only
        die "deployment $version of $svc FAILED; the previous version keeps running. Logs: aws lightsail get-container-log --service-name $svc --container-name app" ;;
    esac
    [ "$waited" -ge 1200 ] && die "deployment $version of $svc still $state after 20 minutes"
    sleep 15; waited=$((waited + 15))
  done

  revoke_tokens "$cfg" "$token_name" others
  prune_images "$svc"
  local code; code="$(curl -s -o /dev/null -w '%{http_code}' "$url$health" || true)"
  say "$app is live: $url  (GET $health -> HTTP $code)"
}

# Revoke this service's Doppler tokens: "others" keeps $keep, "only" revokes just $keep.
revoke_tokens() {
  local cfg="$1" keep="$2" mode="$3" prefix
  prefix="${keep%-*}"
  doppler configs tokens --project "$DOPPLER_PROJECT" --config "$cfg" --json 2>/dev/null \
    | jq -r --arg p "$prefix-" --arg keep "$keep" --arg mode "$mode" '.[]
        | select(.name | startswith($p))
        | select(if $mode == "only" then .name == $keep else .name != $keep end)
        | .slug' \
    | while read -r slug; do
        doppler configs tokens revoke "$slug" --project "$DOPPLER_PROJECT" --config "$cfg" --yes >/dev/null \
          || echo "    warning: could not revoke Doppler token $slug; revoke it in the Doppler dashboard"
      done
}

prune_images() {
  local svc="$1"
  aws lightsail get-container-images --service-name "$svc" --output json \
    | jq -r --argjson keep "$KEEP_IMAGES" '.containerImages | sort_by(.createdAt) | reverse | .[$keep:] | .[].image' \
    | while read -r image; do
        aws lightsail delete-container-image --service-name "$svc" --image "$image" >/dev/null || true
      done
}

for app in "${APPS[@]}"; do deploy_app "$app"; done
say "Done."
