# Demo video and submission

## 90 to 120 second demo script

Prepare first: run `npm run seed`, open the live app, log in as `manager@demo.com`.

| Time | Show | Say |
|---|---|---|
| 0:00 | Dashboard | "This is DevAI, a workspace where software teams plan work, track bugs and see real progress. I built it with MongoDB, Express, React and Node." |
| 0:15 | AI planner: paste "online appointment booking with payments and emails", Generate | "A manager pastes the client's requirements. The AI suggests tasks with acceptance criteria." |
| 0:35 | Edit one title, untick one, Approve | "Nothing is saved until a human approves. The server also re-validates AI output." |
| 0:50 | Kanban board: drag a card | "Tasks get keys like BOOK-12. Dragging updates the status and writes an activity log." |
| 1:05 | Open BOOK-8, show Code activity | "Commits and pull requests that mention the key attach to the task, through GitHub webhooks." |
| 1:25 | Reports: Generate | "One click writes the weekly report from real task and GitHub data." |
| 1:40 | Switch to `/api/docs` or GitHub Actions page | "The API is documented and tested, and CI runs on every push." |

Keep it under two minutes. Do not explain code in the video.

## Before you submit

- [ ] Live URL works in a private window, from a phone too
- [ ] `npm run seed` has been run on the live database
- [ ] README has the live link, the video link and 3 screenshots
- [ ] GitHub repo is public, with meaningful commits, tags v0.1 to v2.0 and CI passing
- [ ] No secrets in the repo (`.env` is in `.gitignore`)
- [ ] CV lists the project with the link and the stack

## Application message (edit and send)

> Hello DCITM team,
>
> I am applying for the Software Engineering Intern role. To show my MERN skills, I built DevAI, a project and issue management platform with an AI task planner and GitHub integration.
>
> Live demo: <link>
> Source code: <github link>
> Two-minute demo video: <link>
>
> It includes JWT authentication with roles, workspace data isolation, a Kanban board, a REST API with Swagger docs and automated tests, signed GitHub webhooks, and AI features that keep a human in control. I am comfortable working independently in a remote setting and I would be glad to discuss any part of it.
>
> Thank you for your time.
> <Your name>, <phone>, <CV link>
