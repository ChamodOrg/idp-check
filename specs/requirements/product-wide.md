# Product-wide

Rules that apply to more than one feature.

## Requirements

- P1 Users sign in through single sign-on before using the app. \[org default\] Applies to: all.
- P2 A user's role (Member or Admin) decides what notes they can read; the service enforces it. Applies to: all.

## Decisions

- Authentication: SSO through the platform identity provider. \[org default\]