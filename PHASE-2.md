# Phase 2 - Connected Product Roadmap

Stage 1 proves the user experience and local decision logic. Phase 2 turns it into a controlled, secure and maintainable product for real participants and Amend administrators.

## Recommended architecture

Keep the system provider-neutral and separate into five services:

1. **Participant application**
   - The existing PWA becomes the participant-facing client.
   - It retains offline read and write capability.
   - It syncs through a versioned HTTPS API when a connection is available.

2. **Identity and consent**
   - Secure account creation using verified email, magic link or another approved authentication method.
   - Short-lived access tokens and secure refresh handling.
   - Explicit consent records for notifications, sensitive reflections and program participation.
   - Separate participant, facilitator and administrator roles.

3. **Application API and database**
   - Versioned REST or GraphQL API.
   - Relational database for users, programs, assessments, content versions, schedules and audit records.
   - Encryption in transit and at rest.
   - Field-level encryption for especially sensitive journal or reflection fields where appropriate.
   - Strict server-side validation and authorisation on every request.

4. **Content-management application**
   - Private Amend administration interface.
   - Draft, review, approval, scheduling and retirement workflow.
   - Full version history and named approver records.
   - Preview of how questions, messages and tasks appear in the participant app.

5. **Notification and scheduling service**
   - Stores Web Push subscriptions and participant timezone preferences.
   - Runs scheduled jobs independently of the participant's device.
   - Sends a neutral notification that does not reveal private journal content or a sensitive theme on the lock screen.
   - Records delivery attempts, errors, retries and opt-outs.

## Suggested data model

### Users

- User ID
- Preferred name
- Email or identity-provider reference
- Timezone
- Locale
- Account status
- Created, updated and deleted timestamps

### Consent records

- Consent type
- Policy or wording version
- Granted or withdrawn time
- Source device and user-agent metadata where legally appropriate
- Notification permission and channel preferences

### Programs and cohorts

- Program ID
- Program version
- Cohort or group
- Start and end dates
- Facilitator access
- Content stage or week

### Assessments

- Assessment definition ID and version
- Question nodes
- Answer options
- Branch conditions
- Scoring rules
- Result calculation rules
- Participant response record
- Completion time
- Calculated result version

Never recalculate an old result using new scoring without preserving the historical version that produced it.

### Content library

Store messages and tasks as separate records with:

- Stable ID
- Content type
- Text or instructions
- Theme tags
- Tone tags
- Program-stage tags
- Audience or cohort rules
- Active dates
- Approval status
- Version
- Author, reviewer and approver
- Created, edited, approved and retired timestamps

### Participant practice

- Daily selected statement
- Daily selected task
- Feedback
- Relevance signal
- Completion
- Optional reflection
- Device-generated time and server-received time
- Sync state and conflict version

### Private journal

Decide whether journal entries belong in cloud storage at all. If cloud sync is offered:

- Make it optional and clearly explained.
- Encrypt sensitive content.
- Limit staff access by default.
- Log every administrative access.
- Define retention and deletion rules.
- Avoid using journal content for automated profiling without explicit, informed consent.

## Web Push flow

A production Web Push implementation needs an active service worker and a server that stores each browser's `PushSubscription` endpoint and encryption material.

Recommended flow:

1. Explain the value before asking for browser permission.
2. Request permission only after a clear participant action.
3. Create or recover the browser push subscription.
4. Send the subscription to the authenticated API.
5. Store device, timezone and consent metadata.
6. Schedule the participant's preferred local reminder time.
7. Select approved content server-side.
8. Queue a neutral push payload.
9. Retry transient failures with capped exponential backoff.
10. Mark permanently invalid subscriptions inactive.
11. Allow immediate opt-out and subscription deletion.

A notification should say something neutral, such as:

> Your Amend practice is ready.

The app can reveal the full statement only after the participant opens it.

## Timezone handling

- Store an IANA timezone, not only a numeric UTC offset.
- Recalculate schedules when daylight-saving rules change.
- Confirm the timezone at sign-in and when the device reports a meaningful change.
- Prevent duplicate sends when clocks move backward.
- Record the intended local send time and actual delivery attempt time.

## Delivery logging

Record:

- Scheduled job ID
- User and subscription ID
- Content version
- Intended send time
- Queue time
- Provider response
- Retry count
- Final status
- Error category

Do not place sensitive statement text in general infrastructure logs.

## Offline sync and conflict handling

Use a local operation queue:

- Every offline change receives a client-generated UUID and timestamp.
- The API treats repeated operation IDs as idempotent.
- Server records include a revision number.
- Simple daily completion events can merge automatically.
- Conflicting journal edits should preserve both versions and ask the participant which to keep.
- Deleted records should use tombstones until all devices have synced.

## Admin content workflow

Recommended states:

```text
Draft -> Content review -> Safety/clinical review -> Approved -> Scheduled -> Live -> Retired
```

Required controls:

- No unapproved content can become live.
- Every live item has an owner and approval timestamp.
- Editing a live item creates a new version.
- Rollback is possible without deleting history.
- Cohort and program-stage rules are previewable before publishing.
- A content kill switch can disable an item immediately.

## Security controls

- TLS everywhere.
- Passwordless or strongly protected authentication.
- Multi-factor authentication for administrators.
- Role-based access and least privilege.
- Server-side input validation.
- Content Security Policy and secure headers.
- Rate limiting and abuse monitoring.
- Secret management outside source control.
- Encrypted backups.
- Regular restore testing.
- Dependency and vulnerability scanning.
- Incident-response and breach-notification process.

## Privacy and governance

Before production, Amend Movement needs professional legal and privacy advice for the intended jurisdictions and participant population.

At minimum define:

- Privacy policy
- Terms of use
- Therapeutic and emergency disclaimers
- What data is collected and why
- Who can access it
- How long it is kept
- How a participant exports or deletes it
- How consent is withdrawn
- How minors, family data and facilitator notes are handled
- How automated recommendations are described

## Data deletion

A participant deletion request should:

1. Re-authenticate the participant.
2. Revoke active sessions.
3. Remove push subscriptions.
4. Stop scheduled jobs.
5. Delete or irreversibly anonymise participant content according to policy.
6. Remove search and analytics copies where applicable.
7. Preserve only legally required audit evidence.
8. Send a completion confirmation without exposing sensitive details.

## Backup and recovery

- Encrypted automated backups.
- Defined recovery-point and recovery-time objectives.
- Restore drills, not only backup creation.
- Separate production and backup credentials.
- Documented recovery ownership.
- Immutable audit records where required.

## Delivery stages

### Phase 2A - Private pilot

- Accounts
- Cloud sync
- Basic admin content library
- Web Push reminders
- Small invited cohort
- Manual facilitator oversight

### Phase 2B - Controlled program platform

- Cohorts and program stages
- Full approval workflow
- Reporting and support operations
- Native Android shell and widget
- Privacy and security review

### Phase 2C - Scaled product

- Multi-program support
- Advanced segmentation with strict governance
- Formal incident response
- Independent security testing
- Accessibility and clinical-safety review

## Acceptance criteria before pilot

- Approved content only
- Verified emergency-support information
- Privacy and consent wording approved
- Account deletion works end to end
- Push opt-out works immediately
- No sensitive text in notification previews or logs
- Offline changes sync without duplication
- Admin access is audited
- Backup restoration has been tested
