# Media reels and self-tapes

Talent can add up to 3 video reels and 3 voice samples to their profile, and applicants can attach one optional self-tape to an application.

## Setup

Uploads go to Cloudinary, using the same variables as profile images:

- `CLOUD_NAME`
- `API_KEY`
- `API_SECRET`

Files land in the Cloudinary folder `crew finder/media` and are uploaded with `resource_type: 'video'` (Cloudinary uses this type for audio too). Cloudinary video and audio limits depend on your plan; check them against the 50 MB video cap.

Without these variables the API still boots. Upload endpoints return `503` with the message "Media uploads are not configured". Reading media and deleting it keep working. Deleting while unconfigured removes the database record only.

## Limits

| Kind | Formats | Max size | Count |
|---|---|---|---|
| Reel | mp4, webm, mov | 50 MB | 3 per user |
| Voice sample | mp3, m4a, wav, ogg | 10 MB | 3 per user |
| Self-tape | mp4, webm, mov | 50 MB | 1 per application, a new upload replaces it |

Each file is checked against an extension and MIME allow-list, then against its magic bytes. The temp file in the OS temp directory is always deleted. If the database write fails, or a limit is hit after the upload, the Cloudinary asset is destroyed.

## Endpoints

| Method | Path | Who |
|---|---|---|
| GET | `/media/users/:userId` | anyone |
| POST | `/media/reels` | authenticated (multipart `file`, optional `title`) |
| POST | `/media/voice-samples` | authenticated |
| DELETE | `/media/:id` | owner, admin |
| GET | `/media/applications/:applicationId/self-tape` | applicant, post owner, admin |
| PUT | `/media/applications/:applicationId/self-tape` | applicant |
| DELETE | `/media/applications/:applicationId/self-tape` | applicant, admin |

## Known limits

- Self-tape URLs are unguessable but not access-controlled. Anyone holding the URL can play the tape.
- Media isn't cleaned up when its user or application is deleted.
- The web does not hide the upload controls when Cloudinary is unconfigured; the user sees the 503 message after trying.
- A self-tape added from the apply form is uploaded after the application is created. If that upload fails, the application stands and the tape can be added from "My applications".
