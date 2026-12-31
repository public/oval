---
name: inbox
description: Use when you need a decision only the operator can make, or something only they can do - a coordinator or the portfolio manager asking them a question in their inbox, reading the answer, or taking a question back.
---

# Ask the operator

The operator reads and answers questions in one inbox, when it suits them, often on a phone. `inbox` is the tool; it
needs no key.

    inbox ask FILE --thread "Release 0.1.0"     a question, in a thread of that name
    inbox ask FILE --file page.png              with pictures or files
    inbox threads                               your threads, and which hold something unread
    inbox read THREAD                           one thread, with the ids of its messages
    inbox reply MESSAGE FILE                    in the same thread
    inbox reply MESSAGE FILE --replaces ID      and take back a question that no longer matters

The answer comes to you as a message and wakes you. Don't wait or ask again: go on with other work, or sleep.

## Ask little

Ask only what is theirs: taste, intent, money, risk, something in their name, something that can't be undone. Decide
the rest yourself and record it. Never ask whether to go on, or what they have already answered: search your beads
first.

## A question they can answer cold

They have forgotten this work, and don't know your names for things. One decision for each question, one question for
each message. In plain sentences, under about 120 words:

1. What it is about, where one meets it, and what it does today.
2. Why it comes up now.
3. What each choice changes for the people who use it, and what it undoes of an earlier decision.

No bead ids, code names, "as above" or "the second option". Something one can see gets a picture of today and one for
each choice.

    :::question
    Should the installer ask before it opens a port?

    Today it opens port 443 without a word. A newcomer on a laptop may not want that. It is one more
    question in an install that has two.

    - [ ] Ask — nobody is surprised; one more thing to answer
    - [ ] Don't ask, and say so at the end — quicker; the port is open until they read it

    Recommended: Ask
    Why: a surprise about an open port costs more trust than a question.
    :::

`:::question-multi` takes several choices, `:::question-text` words of their own. They can always answer something else.

`:::action` is for what only they can do outside, such as signing in somewhere: the order in the first line, then why,
with each command in a code block.

What needs a passkey (a grant, a deploy, a merge) isn't asked here: it is in wicket's or the forge's own list.
