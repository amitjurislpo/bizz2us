#!/usr/bin/env bash
# Deploy bizz2us web and/or admin to AWS Lightsail container services (us-east-1 by default).
# Runs on your own computer, never on hosted CI. See deploy/aws/README.md.
#
#   deploy/aws/deploy.sh web|admin|all [--env test] [--migrate] [--allow-dirty]
#
# AWS: short-lived credentials from the "bizz2us-deploy" profile (role bizz2us-deploy,
#      assumed with your YubiKey).
# Settings: SECRETS_SOURCE=vercel (default) reads each app's Vercel project (`vercel login`;
#      VERCEL_PROJECT_WEB, VERCEL_PROJECT_ADMIN, optional VERCEL_SCOPE and VERCEL_ENVIRONMENT).
#      SECRETS_SOURCE=doppler reads Doppler configs instead (`doppler login`).
set -euo pipefail

REGION="${BIZZ2US_REGION:-us-east-1}" # must be the region of the bizz2us-bootstrap stack
AWS_PROFILE="${AWS_PROFILE:-bizz2us-deploy}"
export AWS_PROFILE AWS_REGION="$REGION" AWS_DEFAULT_REGION="$REGION" AWS_PAGER=""
DOPPLER_PROJECT="${DOPPLER_PROJECT:-bizz2us}"
SECRETS_SOURCE="${SECRETS_SOURCE:-vercel}"
VERCEL_ENVIRONMENT="${VERCEL_ENVIRONMENT:-production}"
POWER="nano" # 0.25 vCPU, 512 MB - about USD 7 a month per service
SCALE=1
KEEP_IMAGES=5

TMP_DIRS=()
cleanup() { [ ${#TMP_DIRS[@]} -eq 0 ] || rm -rf "${TMP_DIRS[@]}"; }
trap cleanup EXIT

die() { echo "deploy: $*" >&2; exit 1; }
say() { echo "==> $*"; }

usage() {
  sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'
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

case "$SECRETS_SOURCE" in
  vercel) SOURCE_TOOLS=(vercel node) ;;
  doppler) SOURCE_TOOLS=(doppler) ;;
  *) die "SECRETS_SOURCE must be vercel or doppler" ;;
esac
for tool in aws lightsailctl docker jq git curl "${SOURCE_TOOLS[@]}"; do
  command -v "$tool" >/dev/null || die "$tool is not installed (see deploy/aws/README.md)"
done
WORK="$(mktemp -d)"; chmod 700 "$WORK"; TMP_DIRS+=("$WORK")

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

vercel_project_for() {
  local var
  var="VERCEL_PROJECT_$(echo "$1" | tr '[:lower:]' '[:upper:]')"
  [ -n "${!var:-}" ] || die "set $var to the name of the $1 project in Vercel"
  echo "${!var}"
}

# Reads one app's settings from Vercel into $WORK/<app>.json (kept only in a private temp folder).
pull_vercel_env() {
  local app="$1" proj dir
  proj="$(vercel_project_for "$app")"
  dir="$WORK/vercel-$app"; mkdir -p "$dir"
  say "Reading settings of Vercel project $proj ($VERCEL_ENVIRONMENT)"
  local scope=()
  [ -n "${VERCEL_SCOPE:-}" ] && scope=(--scope "$VERCEL_SCOPE")
  (cd "$dir" && vercel link --yes --project "$proj" ${scope[@]+"${scope[@]}"} >/dev/null \
    && vercel env pull .env.pulled --environment "$VERCEL_ENVIRONMENT" --yes ${scope[@]+"${scope[@]}"} >/dev/null) \
    || die "could not read Vercel project $proj; run 'vercel login', and set VERCEL_SCOPE to your team"
  node "$ROOT/deploy/aws/dotenv-to-json.mjs" "$dir/.env.pulled" >"$WORK/$app.json"
  rm -rf "$dir"
}

# secret_value <app> <NAME>: a setting's value, or empty.
secret_value() {
  if [ "$SECRETS_SOURCE" = "vercel" ]; then
    jq -r --arg n "$2" '.[$n] // empty' "$WORK/$1.json"
  else
    dget "$DOPPLER_PROJECT" "$(doppler_config_for "$1")" "$2"
  fi
}

# --- Safety checks on each app's settings (values are not printed) ----------------------
for app in "${APPS[@]}"; do
  if [ "$SECRETS_SOURCE" = "vercel" ]; then
    pull_vercel_env "$app"; where="Vercel project $(vercel_project_for "$app")"
  else
    where="Doppler config $DOPPLER_PROJECT/$(doppler_config_for "$app")"
  fi
  say "Checking settings from $where"
  for name in DATABASE_URL AUTH_SECRET; do
    [ -n "$(secret_value "$app" "$name")" ] \
      || die "$name is missing or empty in $where (a Vercel 'Sensitive' variable cannot be read back; add it again as a normal one)"
  done
  if [ "$SECRETS_SOURCE" = "doppler" ]; then
    [ -z "$(secret_value "$app" STORAGE_LOCAL_DIR)" ] \
      || die "STORAGE_LOCAL_DIR is set in $where; container disks are wiped on every deploy. Use BLOB_READ_WRITE_TOKEN."
  fi
  [ "$(secret_value "$app" DEFAULT_OTP)" = "off" ] \
    || echo "    warning: the default sign-in code is ON in $where: anyone who knows it can sign in to the public URL. Set DEFAULT_OTP=off to disable."
  [ -n "$(secret_value "$app" BLOB_READ_WRITE_TOKEN)" ] \
    || echo "    warning: BLOB_READ_WRITE_TOKEN is not set in $where; file uploads will not work"
done

# --- Optional database migration (Neon) -------------------------------------------------
if [ "$MIGRATE" -eq 1 ]; then
  [ "$SECRETS_SOURCE" = "doppler" ] || die "--migrate needs SECRETS_SOURCE=doppler; run prisma migrate deploy yourself"
  cfg="$(doppler_config_for "${APPS[0]}")"
  say "Applying Prisma migrations with DATABASE_URL from $cfg"
  read -r -p "    Run 'prisma migrate deploy' against that database now? [y/N] " answer
  [ "$answer" = "y" ] || die "migration cancelled"
  doppler run --project "$DOPPLER_PROJECT" --config "$cfg" -- corepack pnpm --filter @bizz2us/db db:migrate:deploy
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
  local app="$1" cfg="" svc url image_ref health token_name="" token="" version site_url indexing
  [ "$SECRETS_SOURCE" = "doppler" ] && cfg="$(doppler_config_for "$app")"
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
  site_url="$(secret_value "$app" SITE_URL)"; site_url="${site_url:-$url}"
  indexing="$(secret_value "$app" ALLOW_INDEXING)"
  say "Building $app image ($SHA)"
  docker buildx build --platform linux/amd64 --load \
    --build-arg APP="$app" --build-arg SITE_URL="$site_url" \
    --build-arg ALLOW_INDEXING="$indexing" \
    -t "bizz2us-${app}:${SHA}" .

  say "Pushing image to $svc"
  image_ref="$(aws lightsail push-container-image --service-name "$svc" --label "$app-$SHA" \
    --image "bizz2us-${app}:${SHA}" | grep -o '":[^"]*"' | tail -1 | tr -d '"')"
  [ -n "$image_ref" ] || die "could not read the pushed image name"

  # 3. Container settings. The temporary folder is private and removed right after use.
  local tmp; tmp="$(mktemp -d)"; chmod 700 "$tmp"; TMP_DIRS+=("$tmp")
  if [ "$SECRETS_SOURCE" = "doppler" ]; then
    # A fresh read-only Doppler service token for this deployment.
    token_name="lightsail-${svc}-$(date -u +%Y%m%dT%H%M%SZ)"
    token="$(doppler configs tokens create "$token_name" --project "$DOPPLER_PROJECT" --config "$cfg" --plain)"
    [ -n "$token" ] || die "could not create a Doppler service token"
    jq -n --arg token "$token" '{ DOPPLER_TOKEN: $token, AUTH_TRUST_HOST: "true" }' >"$tmp/env.json"
  else
    # Settings read from Vercel go straight into the container's environment.
    jq '. + { ALLOW_NO_DOPPLER: "1", AUTH_TRUST_HOST: "true" }' "$WORK/$app.json" >"$tmp/env.json"
  fi
  jq -n --arg image "$image_ref" --slurpfile env "$tmp/env.json" '{
    app: { image: $image, ports: { "8080": "HTTP" }, environment: $env[0] }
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
    rm -rf "$tmp"; [ -n "$token_name" ] && revoke_tokens "$cfg" "$token_name" only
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
        [ -n "$token_name" ] && revoke_tokens "$cfg" "$token_name" only
        die "deployment $version of $svc FAILED; the previous version keeps running. Logs: aws lightsail get-container-log --service-name $svc --container-name app" ;;
    esac
    [ "$waited" -ge 1200 ] && die "deployment $version of $svc still $state after 20 minutes"
    sleep 15; waited=$((waited + 15))
  done

  [ -n "$token_name" ] && revoke_tokens "$cfg" "$token_name" others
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
        doppler configs tokens revoke "$slug" --project "$DOPPLER_PROJECT" --config "$cfg" >/dev/null \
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
