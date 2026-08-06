Mern/Pern-Stack Developer POC Task

AI tools are allowed.
However, the submission will be evaluated based on:
Whether you can clearly explain your own code
Whether you can modify the code after submission
Whether your code handles edge cases properly
Whether you understand the security decisions
Whether the project runs correctly with the provided setup steps
Copy-paste code without understanding will be rejected.
After submission, we may ask for a small change or bug fix before moving to the technical interview.

Project Overview
Project Name: Note-Taking App
 Duration: 1-2 days
 Stack: Next.js, TypeScript, Hono.js, PostgreSQL, shadcn/ui
Goal
Build a simple note-sharing app with secure expiring share links.
Requirements
Create a note with:

Title
Content
Expiry date/time
Share type
Access type

Share type should support:

One-time access
Time-based access

Access type should support:

Public access
Password-protected access

Generate a secure share link after note creation.

For password-protected links, generate a dynamic password/access key.

Public links should open without a password.

Password-protected links should unlock only with the correct password/key.

One-time links should expire after the first successful view/unlock.

Time-based links should expire after the selected expiry time.

User should be able to force invalidate/revoke a share link.

Track successful view count:

Public view = count increase
Successful password unlock = count increase
Wrong password = no count increase
Expired/revoked link = no count increase
Pages Required
/login
/register
/notes/new
/notes/[id]
/share/[token]

Keep the UI simple. No complex dashboard is required.
Tech Stack
Frontend:

Next.js
TypeScript
Tailwind CSS

Backend:

Next.js API routes / Route Handlers or Hono.js
PostgreSQL or MongoDB (Preferred:PostgreSQL)
Prisma / Drizzle / Mongoose
Authentication of your choice
Required Edge Cases
Handle:

Invalid share link
Public share link access
Password-protected share link access
Wrong password/key
Expired share link
One-time link already used
Revoked share link
Multiple users opening a one-time link at the same time
Accurate view count update
README Must Include
Setup instructions
Tech stack used
Database schema
Share link flow
Password/key generation logic
Expiry logic
Invalidate/revoke logic
View count logic
Race-condition handling

Also answer briefly:

How do you prevent two users from using a one-time link at the same time?
How do you update view count safely?
How would this work if 1 million people opened the link?
How would you prevent brute-force attempts on password-protected links?
Demo Video Must Show
Note creation
Share link generation
Public share link flow
Password-protected share link flow
Dynamic password/key generation
Wrong password case
One-time expiry case
Time-based expiry case
Force invalidate case
View count update
Deliverables
Submit:

Live demo URL
GitHub repository link
Demo video link
Test credentials





Submission Email
To: jackson@peacockindia.in

CC: admin@peacockindia.in
harish@peacockindia.in
shreeram@peacockindia.in

Subject: MERN/PERN Stack Developer POC Submission – [Your Name]
Evaluation
We will evaluate:

Core functionality
Security
Race-condition handling
View count accuracy
Code quality
Simple UI
README clarity
Demo explanation



