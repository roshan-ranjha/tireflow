# Security Policy

## Reporting a vulnerability

Do not disclose credentials, access tokens, customer data, or exploitable details in public issues. Until a private security contact is configured for this repository, contact the repository owner privately through their verified GitHub contact method.

## Deployment security baseline

- Store all secrets in deployment-provider secret storage.
- Use TLS for application and database connections.
- Restrict database network access and use a least-privilege database account.
- Restrict administrator access and review role provisioning.
- Keep dependencies patched and run automated checks before deployment.
- Back up the database and periodically test restoration.
