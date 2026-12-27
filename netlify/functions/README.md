# Server-side functions

Place trusted server-side actions here. Secrets must be read from `process.env` and never returned to the browser.

For a payment integration, implement:
1. Authenticated order creation (verify user and course price from database).
2. Provider order creation using server-only credentials.
3. Webhook signature verification using the provider's official current specification.
4. Idempotent payment status updates.
5. Enrollment only after verified successful payment.
6. Refund and reconciliation handling.

The current project deliberately does not claim that payment processing is live. Configure and test the chosen provider before accepting money.
