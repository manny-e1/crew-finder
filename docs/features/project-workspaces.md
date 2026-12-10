# Project workspaces

A project groups a director's audition posts. Its cast and crew list fills in as applicants are booked. Directors reach their projects from the "Projects" link in the header (`/projects`, `/projects/:id`).

## Data

- A project has an owner, a title (3 - 120 characters), a description (up to 2000), a type, a status (default `CASTING`), a region, a start date and manual members.
- An audition post belongs to at most one project, through its `project` field. Attaching a post to a second project moves it.
- Nothing about the roster is stored on the project except manual members.

## Roster

The roster is derived on every request from applications with status `BOOKED` on the project's posts:

- Department is `CAST` when the post's talents include `ACTOR`, otherwise `CREW`.
- The role title is the post title.
- `bookedAt` is the latest `BOOKED` entry in the application's status history.

Moving an application out of `BOOKED` (back to `OFFERED`, through `PATCH /applications/:id/status`) removes the member. Manual members (name, role title, department and an optional user) are added and removed by the owner. Open roles are the project's posts that have no booked application.

## Endpoints

| Method | Path | Who |
|---|---|---|
| POST | `/projects` | director |
| GET | `/projects` | own projects; admin sees all |
| GET | `/projects/:id` | owner, admin |
| GET | `/projects/:id/summary` | any signed-in user; `{ _id, title, type }` only |
| PUT | `/projects/:id` | owner, admin |
| DELETE | `/projects/:id` | owner, admin; posts are kept with `project` unset |
| PUT | `/projects/:id/auditionposts/:postId` | owner; the caller must also own the post |
| DELETE | `/projects/:id/auditionposts/:postId` | owner, admin |
| GET | `/projects/:id/roster` | owner, admin |
| POST | `/projects/:id/members` | owner |
| DELETE | `/projects/:id/members/:memberId` | owner; manual members only |

Anyone else gets `403`, an unknown or malformed id gets `404`.

## Web

- `/projects` lists project cards and has the new-project form.
- `/projects/:id` has an Auditions tab (status counts, a link to each pipeline board, attach and detach) and a Cast and crew tab (roster, manual members, open roles).
- On an audition page the owner sees a project picker; other viewers see the project title when the post has one.

## Notes

- No migration is needed. Existing posts simply have no `project`.
- The attach list on the project page filters the paged audition list by author in the browser, because there is no per-author listing endpoint. It reads up to 500 recent posts.
