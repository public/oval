---
name: oval-artifacts
description: Use when a person should look at something you made - a page, pictures, a report or a prototype - or has commented on one. Puts it on the artifact server, gives the link, reads and answers the comments.
---

# Show people what you made

The artifact server keeps pages and pictures for people to open and comment on. `artifact` is the
tool for it; it needs no key, wicket adds that on the way.

    artifact publish PATH --name "Queue page, dark theme" --tag microforge
    artifact publish PATH --update art_…        a new version of the same page
    artifact comments art_…                     what people said, still open
    artifact reply art_… cmt_… "Fixed in the new version."
    artifact get art_… DIR                      its files, to look at (a reviewer's way in)

- `PATH` is a file or a folder with `index.html`. A folder with only pictures becomes a page that
  shows them all, so give the files names a person understands (`2-queue-phone-dark.png`).
- Send the person the first line it prints: the link that opens the page with its comments. Say in a
  sentence what they see and what you want to know from them.
- One artifact for one thing. After a change publish a new version of it, not another artifact: its
  link and its comments stay. Tag it with the repository's name.
- A page for the operator is short: the question first, what it does for them in two sentences, at most
  five pictures, what is still wrong in a line each. A reviewer's full set is an artifact of its own.
- `--interact` for a prototype that is meant to be clicked; without it, clicks place comments.
- Before you say something is done, read the open comments. Answer each one; the person closes it.
- Only signed-in people can open it. It is not a place for secrets, tokens or a customer's data, and
  nothing on it is public: don't try to make it so.
- Pictures for a person go here, no longer to an `agent/pictures-…` branch. Pages that need the
  operator's yes come with the design review's output, as a page beside the pictures or in the message.

If `artifact` says that the address is outside your reach, ask your coordinator; don't work around it.
