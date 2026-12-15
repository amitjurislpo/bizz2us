# Deploying bizz2us to AWS (Lightsail containers, Mumbai)

Both apps run as AWS Lightsail container services in `ap-south-1`:

| App   | Lightsail service        | Size                          | Health check |
| ----- | ------------------------ | ----------------------------- | ------------ |
| web   | `bizz2us-web-<env>`      | Nano: 0.25 vCPU, 512 MB, x1   | `/`          |
| admin | `bizz2us-admin-<env>`    | Nano: 0.25 vCPU, 512 MB, x1   | `/login`     |

- **Cost:** about USD 7 a month per service, so about USD 14 for both, at the list price
  (check the Mumbai price in the Lightsail console). Each service includes HTTPS on a
  `*.ap-south-1.cs.amazonlightsail.com` URL and 500 GB of data transfer a month. A budget alarm
  at USD 20 emails you at 80% actual and 100% forecast. Neon, Vercel Blob and Doppler are billed
  outside AWS.
- **Database:** Neon PostgreSQL (unchanged). RDS comes later.
- **File uploads:** Vercel Blob (`BLOB_READ_WRITE_TOKEN`) until the S3 adapter exists.
- **Secrets:** Doppler only. AWS never stores them. Each deployment creates a fresh,
  read-only Doppler service token for that app's config and passes it to the container
  (`DOPPLER_TOKEN`). At start-up `deploy/aws/start.mjs` loads every secret from Doppler, then
  removes the token from the app's environment. A successful deploy revokes the previous token.
- **Why not App Runner:** AWS closed App Runner to new customers on 30 April 2026.
- **No hosted CI.** Deploys run from your own computer, with short-lived AWS credentials
  from a YubiKey sign-in on the scoped role `bizz2us-deploy`.

## What the deploy role can do

Created by `bootstrap.yaml`. The deploy role can only manage Lightsail **container services** in
`ap-south-1`: create or update a service, push images, deploy, read logs and metrics.
It cannot delete a service, and it has no access to anything else (IAM, billing, other
regions). Sessions last at most 1 hour. The role can only be assumed by the one principal
you name, and (for an IAM user) only with a fresh MFA sign-in.

## One-time setup

### 1. Tools on your computer

AWS CLI v2, [`lightsailctl`](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-install-software.html)
(the AWS CLI plugin that pushes images), Docker with `buildx`, the Doppler CLI (`doppler login`),
`jq`, `git` and `curl`. On Apple Silicon the script builds `linux/amd64` images, which is slower
but correct.

### 2. Your YubiKey sign-in (pick one)

**A. IAM Identity Center (recommended: no long-lived keys at all).** Register the YubiKey as a
security key (FIDO2) for your Identity Center user. Give yourself a permission set whose only
permission is `sts:AssumeRole` on `arn:aws:iam::<ACCOUNT_ID>:role/bizz2us-deploy`.
In `~/.aws/config`:

```ini
[sso-session bizz2us]
sso_start_url = https://<your-portal>.awsapps.com/start
sso_region = <identity-center-region>
sso_registration_scopes = sso:account:access

[profile bizz2us-sso]
sso_session = bizz2us
sso_account_id = <ACCOUNT_ID>
sso_role_name = <permission-set-name>
region = ap-south-1

[profile bizz2us-deploy]
source_profile = bizz2us-sso
role_arn = arn:aws:iam::<ACCOUNT_ID>:role/bizz2us-deploy
duration_seconds = 3600
region = ap-south-1
```

Sign in with `aws sso login --sso-session bizz2us` (the browser asks for the YubiKey).
For the bootstrap, `DeployerPrincipalArn` is your permission set's role ARN. Get the exact
value with `aws iam get-role --role-name AWSReservedSSO_<name>_<suffix> --query Role.Arn`.
Set `RequireMfa=false`, because Identity Center already enforced the YubiKey.

**B. IAM user + MFA.** The AWS CLI accepts only a 6-digit TOTP code for MFA, not a FIDO2 touch.
So register the YubiKey's OATH applet (Yubico Authenticator) as the user's *virtual* MFA device.
The user's access key can do nothing except assume `bizz2us-deploy` with MFA.

```ini
[profile bizz2us-user]
region = ap-south-1
# access key of the IAM user, kept in ~/.aws/credentials

[profile bizz2us-deploy]
source_profile = bizz2us-user
role_arn = arn:aws:iam::<ACCOUNT_ID>:role/bizz2us-deploy
mfa_serial = arn:aws:iam::<ACCOUNT_ID>:mfa/<device-name>
duration_seconds = 3600
region = ap-south-1
```

The CLI asks for the code (`ykman oath accounts code` shows it). Use `RequireMfa=true`.

### 3. Bootstrap (an account administrator, once)

```sh
aws cloudformation deploy --region ap-south-1 \
  --stack-name bizz2us-bootstrap \
  --template-file deploy/aws/bootstrap.yaml \
  --capabilities CAPABILITY_NAMED_IAM \
  --parameter-overrides \
    DeployerPrincipalArn=<arn from step 2> RequireMfa=<true|false> \
    BudgetAlertEmail=<you@example.com> MonthlyBudgetUsd=20
```

### 4. Doppler

One config per app, for example `test_web` and `test_admin` in project `bizz2us`.
They need at least `DATABASE_URL` (Neon), `AUTH_SECRET` (a different one per app),
`BLOB_READ_WRITE_TOKEN`, `RESEND_API_KEY` and `AUTH_EMAIL_FROM`.

- **Optional:** `SITE_URL` (the public origin, once there is a custom domain; by default the
  Lightsail URL is used) and `NEXT_PUBLIC_WHATSAPP_NUMBER`. These two are baked into the build.
- **Refused by the script:** `STORAGE_LOCAL_DIR`, because the container disk is wiped on every
  deploy. `FIXED_TEST_OTP` is also refused, because it would let anyone sign in to the public
  URL. You can allow it for a closed test with `ALLOW_FIXED_TEST_OTP=1`.
- **Why the script blocks those two:** the app only switches off the fixed OTP and local storage
  when `VERCEL_ENV=production`, and that variable is never set outside Vercel.

## Deploy

```sh
aws sso login --sso-session bizz2us        # option A; option B asks for the code itself
export DOPPLER_CONFIG_WEB=test_web DOPPLER_CONFIG_ADMIN=test_admin
deploy/aws/deploy.sh all                    # or: web | admin
```

The script does the following, in order:

1. Checks that you are signed in as the assumed role `bizz2us-deploy` and that the git tree
   is clean. The image tag is the commit.
2. Checks the Doppler configs. Values are never printed.
3. Creates the container service on the first run.
4. Builds and pushes the image.
5. Creates a new Doppler service token and deploys.
6. Waits until the deployment is `ACTIVE`, then revokes the old token and keeps the last 5 images.

If a deployment fails, the previous version keeps serving, and the script revokes the new token.

Options:

- `--env <name>`: deploy another environment (the default is `test`).
- `--migrate`: run `prisma migrate deploy` against the web config's `DATABASE_URL` first,
  after asking you to confirm. If the Neon database was created with `db push`, it has no
  migration history. In that case, baseline it once with `prisma migrate resolve` before using
  this flag.

Logs: `aws lightsail get-container-log --service-name bizz2us-web-test --container-name app`.

## Not covered yet

- **Custom domain:** Lightsail supports custom domains with a certificate on the container
  service. Set `SITE_URL` and `AUTH_URL` in Doppler when you add one.
- **S3 storage adapter** and **RDS**: planned.
- **Staging and production:** run with `--env prod` and separate Doppler configs. That adds
  about USD 14 a month.
