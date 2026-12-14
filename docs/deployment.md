# Production deployment

The CI workflow tests and builds the client and runs server tests. Successful pushes to main (or manual workflow dispatch on main) deploy Firebase Hosting after both jobs succeed. Pull requests do not deploy. Hosting only: Firestore rules must be reviewed and deployed separately; Render backend deployment is separate.

## One-time authentication

Use the official Firebase Hosting GitHub Action service-account setup guide: https://github.com/FirebaseExtended/action-hosting-deploy/blob/main/docs/service-account.md . Create a dedicated service account for project preptrack-c7d42 with the required Hosting permissions, and add its JSON key in GitHub repository Settings > Secrets and variables > Actions as FIREBASE_SERVICE_ACCOUNT_PREPTRACK_C7D42. Never commit the key or paste it into chat. Alternatively use firebase init hosting:github from client to provision the secret, then discard generated workflow files to avoid duplicate deployment pipelines; keep the existing ci.yml. Verify the secret name matches.

Deploy tested rules separately: from client, firebase deploy --only firestore:rules --project preptrack-c7d42.

Once the secret is configured, run CI from GitHub Actions on main or push a tested change. Confirm the deployment job succeeds and verify https://preptrack.ankurrai.in and https://preptrack-c7d42.web.app. The production build uses https://preptrack-msu9.onrender.com.

Only committed assets are deployed, including the optional developer portrait and extension changes if present. No local files are uploaded by CI.
