# Task Dashboard

A multi-project task management app: Users create Projects, invite other Users to them, and organise work as Tasks on each Project's Board.

## Language

### People and access

**User**:
A person with an account. Can see only the Projects they are a Member of.
_Avoid_: Account, team member, person

**Profile**:
A User's stored identity: a display name and an email address. A visitor in a Demo Session has no email, because they sign in anonymously. Created automatically the first time someone signs in. The display name comes from Google and falls back to the email's local part. A User can read only their own Profile and those of Users who share a Project with them.
_Avoid_: Account, user record

**Project**:
A unit of collaborative work with a fixed set of Members and exactly one Board. The permission boundary: visibility and access are decided per Project.
_Avoid_: Workspace, team, organisation

**Member**:
A User's relationship to one Project. A User is a Member of every Project they created or were invited to. A Member cannot leave a Project; only the Owner can remove them.
_Avoid_: Team member, collaborator, participant

**Owner**:
The Member who created the Project. Exactly one per Project; cannot be changed and cannot leave without deleting the Project. Only the Owner may delete the Project or remove Members.
_Avoid_: Admin, creator, manager

**Invite**:
Adding an existing User to a Project as a Member, found by exact email address. Takes effect immediately; there is no pending state and no accept or decline. Any Member may invite.
_Avoid_: Invitation (as a stored thing), request, join

**Demo Session**:
A visitor's throwaway sandbox, started from "Try the demo", in which they choose to be Owner or Member of a freshly seeded Project that no other visitor shares. The visitor signs in anonymously, and the sandbox is deleted a day after it starts. Invite in a Demo Session finds only the Personas.
_Avoid_: Guest mode, trial, demo account

**Persona**:
One of four fixed sample Users that every Demo Session's Project is populated with. Three are Members of each sandbox and one is not, and the Invite form suggests that one. A Persona has a Profile and an email address ending `@demo.invalid`, but nobody can sign in as one. When the visitor chooses Member, the first Persona is the Owner.
_Avoid_: Demo user, bot, fake user

### Work

**Board**:
The single set of columns and Tasks belonging to a Project. Never exists without a Project.
_Avoid_: Task board, kanban, sub-board

**Task**:
A unit of work on a Board, with a title, optional description, Status, Priority, optional Deadline and optional Assignee.
_Avoid_: Card, ticket, issue, item

**Status**:
Which column a Task is in. The columns are fixed: To do, In progress, Done. A Task's column and its Status are the same thing.
_Avoid_: State, stage, list

**Assignee**:
The Member a Task is assigned to. A Task has zero or one.
_Avoid_: Owner (of a task), responsible person

**Priority**:
How urgent a Task is: None, Low, Medium or High.
_Avoid_: Severity, importance, urgency

**Deadline**:
The calendar date a Task is due. A date only, with no time of day and no timezone.
_Avoid_: Due date, due time, SLA

**Overdue**:
A Task whose Deadline is before today's date in the viewer's local calendar and whose Status is not Done.
_Avoid_: Late, expired
