# Deployment and Operations

## Environment

Set these backend variables in the production platform:

- `PORT`
- `MONGO_URI`
- `JWT_SECRET`
- `FRONTEND_URLS` as comma-separated HTTPS origins
- `NODE_ENV=production`

Set `NEXT_PUBLIC_API_URL` in the frontend build environment to the HTTPS API origin.

## Database backup

Run MongoDB backups before deployments:

```powershell
mongodump --uri="$env:MONGO_URI" --archive="attendance-backup.archive"
```

Restore with:

```powershell
mongorestore --uri="$env:MONGO_URI" --archive="attendance-backup.archive"
```

Store backups in encrypted external storage and test restoration periodically.

## Deployment checks

1. Run frontend lint/build and backend tests.
2. Confirm the `/api/health` endpoint returns HTTP 200.
3. Confirm MongoDB connectivity.
4. Confirm CORS origins and HTTP-only cookie settings.
5. Verify employee login, admin login, attendance, leave, CSV export, and corrections.
